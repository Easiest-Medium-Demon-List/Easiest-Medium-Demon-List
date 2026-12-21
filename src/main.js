const app = document.querySelector("#app");

const navigation = [
  ["list", "List"],
  ["demotes", "Demotes"],
  ["legacy", "Legacy"],
  ["blacklists", "Blacklists"],
  ["platformer", "Platformer"],
  ["leaderboard", "Leaderboard"],
  ["packs", "Packs"]
];

const DISCORD_INVITE_URL = "https://discord.gg/REPLACE_WITH_INVITE";

app.innerHTML = `
  <header class="site-header">
    <a class="brand" href="#home" aria-label="EMDL home">
      <img src="./assets/emdl-demon.webp" alt="">
      <span>EMDL</span>
    </a>
    <nav class="main-nav" aria-label="Main navigation">
      ${navigation.map(([id, label]) => `<a href="#${id}">${label}</a>`).join("")}
    </nav>
    <a class="discord-link" href="${DISCORD_INVITE_URL}" target="_blank" rel="noopener noreferrer" aria-label="Join the EMDL Discord">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.7 5.2a18.4 18.4 0 0 0-4.5-1.4l-.6 1.2a16.8 16.8 0 0 0-5.2 0l-.6-1.2a18.4 18.4 0 0 0-4.5 1.4C1.5 9.4.7 13.5 1.1 17.5a18.2 18.2 0 0 0 5.5 2.8l1.2-2a11.8 11.8 0 0 1-1.9-.9l.5-.4a13.1 13.1 0 0 0 11.2 0l.5.4a11.8 11.8 0 0 1-1.9.9l1.2 2a18.2 18.2 0 0 0 5.5-2.8c.5-4.7-.8-8.8-3.2-12.3ZM8.7 14.8c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Zm6.6 0c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Z"/></svg>
    </a>
    <button class="menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded="false">☰</button>
  </header>
`;

const menuButton = app.querySelector(".menu-toggle");
const nav = app.querySelector(".main-nav");
menuButton.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
});
