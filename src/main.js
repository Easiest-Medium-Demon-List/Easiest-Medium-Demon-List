import { loadCoreData } from "./data.js";

const app = document.querySelector("#app");
const DISCORD_INVITE_URL = "https://discord.gg/REPLACE_WITH_INVITE";

const navigation = [
  { id: "list", label: "List" },
  { id: "demotes", label: "Demotes" },
  { id: "legacy", label: "Legacy" },
  { id: "blacklists", label: "Blacklists" },
  { id: "platformer", label: "Platformer" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "packs", label: "Packs" }
];

const categoryByPage = {
  list: "list",
  demotes: "demotes",
  legacy: "legacy",
  blacklists: "blacklist"
};

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function currentPage() {
  const page = location.hash.replace(/^#\/?/, "").split("/")[0];
  return ["home", ...navigation.map(item => item.id)].includes(page) ? page : "home";
}

function renderHome(core) {
  return `
    <section class="home-hero">
      <div class="hero-copy">
        <p class="eyebrow">GEOMETRY DASH · COMMUNITY LIST</p>
        <h1>Easiest Medium Demon List</h1>
        <p class="hero-description">Explore the rankings, discover levels, and follow player records across the EMDL.</p>
        <a class="primary-link" href="#list">Explore the list <span aria-hidden="true">→</span></a>
      </div>
      <div class="hero-stats" aria-label="List statistics">
        <div><strong>${core.rankedLevels.length}</strong><span>Ranked levels</span></div>
        <div><strong>${core.packs.length}</strong><span>Packs</span></div>
        <div><strong>${core.changelog.length}</strong><span>Changelog entries</span></div>
      </div>
    </section>
    <section class="home-intro">
      <h2>Welcome to EMDL</h2>
      <p>The Easiest Medium Demon List is a community-maintained ranking of Geometry Dash levels, alongside records, packs and player standings.</p>
    </section>`;
}

function renderCategory(core, page) {
  const categoryId = categoryByPage[page];
  const category = core.rankedLevels.filter(level => level.category?.id === categoryId);
  const title = navigation.find(item => item.id === page)?.label || page;
  const rows = category.slice(0, 100).map(level => `
    <a class="level-row" href="#level/${encodeURIComponent(level.path)}">
      <span class="level-rank">#${level.rank}</span>
      <span class="level-name">${escapeHTML(level.name)}</span>
      <span class="level-arrow" aria-hidden="true">↗</span>
    </a>`).join("");

  return `
    <section class="page-section">
      <p class="eyebrow">EMDL RANKINGS</p>
      <h1>${escapeHTML(title)}</h1>
      <p class="section-description">${category.length} levels in this section.</p>
      <div class="level-list">${rows || '<p class="empty-state">No levels are currently listed here.</p>'}</div>
      ${category.length > 100 ? '<p class="list-note">Showing the first 100 entries. Full pagination will be added with the list view.</p>' : ""}
    </section>`;
}

function renderPlaceholder(page) {
  const item = navigation.find(entry => entry.id === page);
  const title = item?.label || "EMDL";
  const descriptions = {
    platformer: "Browse the platformer rankings.",
    leaderboard: "See player points earned from records and verifications across the list.",
    packs: "Browse level packs and track completed sets."
  };
  return `
    <section class="page-section">
      <p class="eyebrow">EMDL</p>
      <h1>${escapeHTML(title)}</h1>
      <p class="section-description">${descriptions[page] || "This section is being built."}</p>
      <div class="coming-soon">This section is not implemented yet.</div>
    </section>`;
}

function render(core) {
  const page = currentPage();
  const active = page === "home" ? "" : page;
  const content = page === "home"
    ? renderHome(core)
    : categoryByPage[page]
      ? renderCategory(core, page)
      : renderPlaceholder(page);

  app.innerHTML = `
    <header class="site-header">
      <a class="brand" href="#home" aria-label="EMDL home">
        <img src="./assets/emdl-logo.svg" alt="EMDL — Easiest Medium Demon List">
      </a>
      <nav class="main-nav" aria-label="Main navigation">
        ${navigation.map(item => `<a href="#${item.id}" class="${active === item.id ? "active" : ""}" ${active === item.id ? 'aria-current="page"' : ""}>${item.label}</a>`).join("")}
      </nav>
      <a class="discord-link" href="${DISCORD_INVITE_URL}" target="_blank" rel="noopener noreferrer" aria-label="Join the EMDL Discord">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.7 5.2a18.4 18.4 0 0 0-4.5-1.4l-.6 1.2a16.8 16.8 0 0 0-5.2 0l-.6-1.2a18.4 18.4 0 0 0-4.5 1.4C1.5 9.4.7 13.5 1.1 17.5a18.2 18.2 0 0 0 5.5 2.8l1.2-2a11.8 11.8 0 0 1-1.9-.9l.5-.4a13.1 13.1 0 0 0 11.2 0l.5.4a11.8 11.8 0 0 1-1.9.9l1.2 2a18.2 18.2 0 0 0 5.5-2.8c.5-4.7-.8-8.8-3.2-12.3ZM8.7 14.8c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Zm6.6 0c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Z"/></svg>
      </a>
      <button class="menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded="false">☰</button>
    </header>
    <main class="page-content">${content}</main>
    <footer class="site-footer"><span>EMDL</span><span>Easiest Medium Demon List</span></footer>`;

  const menuButton = app.querySelector(".menu-toggle");
  const nav = app.querySelector(".main-nav");
  menuButton.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(open));
  });
  nav.addEventListener("click", event => {
    if (event.target.closest("a")) nav.classList.remove("open");
  });
}

try {
  const core = await loadCoreData();
  window.EMDL = Object.freeze({ core });
  render(core);
  window.addEventListener("hashchange", () => render(core));
  document.documentElement.dataset.emdlReady = "true";
} catch (error) {
  console.error(error);
  app.innerHTML = `<main class="error-state"><h1>EMDL could not load</h1><p>${escapeHTML(error.message)}</p></main>`;
}
