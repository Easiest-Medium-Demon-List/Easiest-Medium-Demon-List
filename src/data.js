const DATA_BASE = new URL("../data/", import.meta.url);

async function readJSON(file) {
  const response = await fetch(new URL(file, DATA_BASE));
  if (!response.ok) throw new Error(`Could not load data/${file}: ${response.status}`);
  return response.json();
}

const round = value => Math.round((value + Number.EPSILON) * 1000) / 1000;

export const CATEGORIES = Object.freeze([
  { id: "list", label: "List", first: 1, last: 150 },
  { id: "legacy", label: "Legacy", first: 151, last: 305 },
  { id: "demotes", label: "Demotes", first: 306, last: 433 },
  { id: "blacklist", label: "Blacklist", first: 434, last: Infinity }
]);

export function getCategory(rank) {
  return CATEGORIES.find(category => rank >= category.first && rank <= category.last) ?? null;
}

export function scoreRecord(rank, percent, percentToQualify = 100) {
  if (rank > 433) return 1;
  if (rank > 305) return 2;
  if (rank > 150) return 5;
  if (percent < 100) return 0;

  const scaled = (-7.3731 * Math.sqrt(rank - 1) + 100)
    * ((percent - (percentToQualify - 1)) / (100 - (percentToQualify - 1)));
  const nonNegative = Math.max(0, scaled);
  return percent !== 100
    ? round(nonNegative - nonNegative / 3)
    : Math.max(round(nonNegative), 0);
}

export async function loadCoreData() {
  const [paths, summaries, packs, changelog, editors, extraLevels] = await Promise.all([
    readJSON("_list.json"),
    readJSON("_list-summary.json"),
    readJSON("_packlist.json"),
    readJSON("_changelog.json"),
    readJSON("_editors.json"),
    readJSON("levels.json")
  ]);

  const summaryByPath = new Map(summaries.map(item => [item.path, item]));
  const rankedLevels = paths.map((path, index) => {
    const rank = index + 1;
    return {
      ...summaryByPath.get(path),
      path,
      rank,
      name: summaryByPath.get(path)?.name || path,
      category: getCategory(rank)
    };
  });

  return { paths, summaries, rankedLevels, packs, changelog, editors, extraLevels };
}

export async function loadLevel(path) {
  const level = await readJSON(`${encodeURIComponent(path)}.json`);
  return { ...level, path, records: [...(level.records || [])].sort((a, b) => b.percent - a.percent) };
}

export async function loadAllRankedLevels(core, concurrency = 12) {
  const loaded = [];
  for (let offset = 0; offset < core.paths.length; offset += concurrency) {
    const batch = await Promise.all(core.paths.slice(offset, offset + concurrency).map(async (path, index) => {
      try {
        return { ...(await loadLevel(path)), ...core.rankedLevels[offset + index] };
      } catch (error) {
        return { ...core.rankedLevels[offset + index], loadError: error.message, records: [] };
      }
    }));
    loaded.push(...batch);
  }
  return loaded;
}

export async function calculateLeaderboard(core) {
  const levels = await loadAllRankedLevels(core);
  const players = new Map();

  function playerFor(name) {
    const label = String(name || "Unknown").trim();
    const existing = [...players.keys()].find(key => key.toLowerCase() === label.toLowerCase());
    const key = existing || label;
    if (!players.has(key)) {
      players.set(key, { user: key, verified: [], completed: [], progressed: [], packs: [], total: 0 });
    }
    return players.get(key);
  }

  for (const level of levels) {
    if (level.loadError) continue;
    const rank = level.rank;
    const verifier = playerFor(level.verifier);
    verifier.verified.push({
      rank, level: level.name,
      score: scoreRecord(rank, 100, level.percentToQualify || 100),
      link: level.verification
    });

    for (const record of level.records) {
      const player = playerFor(record.user);
      const entry = {
        rank, level: level.name, levelPath: level.path,
        percent: record.percent,
        score: scoreRecord(rank, record.percent, level.percentToQualify || 100),
        link: record.link
      };
      (record.percent === 100 ? player.completed : player.progressed).push(entry);
    }
  }

  const result = [...players.values()];
  for (const player of result) {
    player.total = round([...player.verified, ...player.completed, ...player.progressed]
      .reduce((sum, item) => sum + item.score, 0));
    const completedPaths = new Set(player.completed.map(item => item.levelPath));
    player.packs = core.packs.filter(pack =>
      pack.levels?.length && pack.levels.every(path => completedPaths.has(path))
    );
  }
  return result.sort((a, b) => b.total - a.total);
}

export function formatChangelogEntry(entry) {
  const position = entry.aboveLevel && entry.belowLevel
    ? `, above ${entry.aboveLevel} and below ${entry.belowLevel}`
    : entry.aboveLevel ? `, below ${entry.aboveLevel}`
      : entry.belowLevel ? `, above ${entry.belowLevel}` : "";

  switch (entry.action) {
    case "Placed": return `${entry.level} was placed at #${entry.toRank}${position}`;
    case "Removed": return `${entry.level} was removed from #${entry.fromRank}`;
    case "Moved": return `${entry.level} was moved from #${entry.fromRank} to #${entry.toRank}${position}`;
    case "Promoted": return `${entry.level} was promoted to #${entry.toRank}${position}`;
    case "Demoted": return `${entry.level} was demoted to ${entry.toList || "Legacy List"}`;
    default: return entry.detail || "List updated.";
  }
}
