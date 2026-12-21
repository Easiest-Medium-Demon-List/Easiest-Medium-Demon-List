import { loadCoreData } from "./data.js";

const status = document.querySelector("#app");

try {
  const core = await loadCoreData();
  window.EMDL = Object.freeze({ core });
  status.textContent = [
    "EMDL core loaded.",
    `${core.rankedLevels.length} ranked entries`,
    `${core.packs.length} packs`,
    `${core.changelog.length} changelog entries`,
    "",
    "The interface has intentionally not been built yet."
  ].join("\n");
  document.documentElement.dataset.emdlReady = "true";
} catch (error) {
  console.error(error);
  status.textContent = `EMDL could not load its data: ${error.message}`;
  status.setAttribute("role", "alert");
}
