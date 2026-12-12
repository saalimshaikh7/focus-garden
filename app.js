const MODES = {
  focus: { seconds: 25 * 60, label: "TIME TO FOCUS", hint: "One thing at a time", button: "Start focus" },
  short: { seconds: 5 * 60, label: "A SMALL PAUSE", hint: "Let your mind wander", button: "Start break" },
  long: { seconds: 15 * 60, label: "A PROPER REST", hint: "You’ve earned a slower moment", button: "Start break" }
};
const RING_LENGTH = 729;
const clock = document.querySelector("#clock");
const modeLabel = document.querySelector("#mode-label");
const clockHint = document.querySelector("#clock-hint");
const startButton = document.querySelector("#start-button");
const ring = document.querySelector(".ring-progress");
const tabs = [...document.querySelectorAll(".mode-tab")];
const plants = [...document.querySelectorAll(".plant")];
const today = new Date().toLocaleDateString("en-CA");
let mode = "focus";
let remaining = MODES[mode].seconds;
let timerId = null;
let endAt = null;
let stats = loadStats();

function loadStats() {
  try {
    const saved = JSON.parse(localStorage.getItem("focus-garden-stats"));
    if (saved && Number.isFinite(saved.sessions)) return { sessions: saved.sessions, streak: saved.streak || 0, lastDay: saved.lastDay || "" };
  } catch (_) { /* Start fresh if storage is unavailable. */ }
  return { sessions: 0, streak: 0, lastDay: "" };
}
function saveStats() {
  try { localStorage.setItem("focus-garden-stats", JSON.stringify(stats)); } catch (_) { /* Timer still works without storage. */ }
}
function paint() {
  const minutes = Math.floor(remaining / 60).toString().padStart(2, "0");
  const seconds = (remaining % 60).toString().padStart(2, "0");
  clock.textContent = `${minutes}:${seconds}`;
  ring.style.strokeDashoffset = String(RING_LENGTH * (1 - remaining / MODES[mode].seconds));
  document.title = `${minutes}:${seconds} · Focus Garden`;
}
function stopTimer() {
  clearInterval(timerId);
  timerId = null;
  endAt = null;
  startButton.innerHTML = `<span class="button-icon">▶</span><span>${MODES[mode].button}</span>`;
}
function chooseMode(nextMode) {
  if (timerId) stopTimer();
  mode = nextMode;
  remaining = MODES[mode].seconds;
  tabs.forEach(tab => {
    const selected = tab.dataset.mode === mode;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
  modeLabel.textContent = MODES[mode].label;
  clockHint.textContent = MODES[mode].hint;
  ring.style.stroke = mode === "focus" ? "var(--green)" : "#d3a276";
  paint();
  startButton.innerHTML = `<span class="button-icon">▶</span><span>${MODES[mode].button}</span>`;
}
function completeSession() {
  stopTimer();
  remaining = 0;
  paint();
  if (mode === "focus") {
    const yesterday = new Date(Date.now() - 86400000).toLocaleDateString("en-CA");
    stats.streak = stats.lastDay === today ? stats.streak : stats.lastDay === yesterday ? stats.streak + 1 : 1;
    stats.lastDay = today;
    stats.sessions += 1;
    saveStats();
    renderGarden(true);
    document.querySelector("#session-message").textContent = "Lovely work. Your garden grew a little.";
  }
  clockHint.textContent = "A session well spent";
}
function tick() {
  remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
  paint();
  if (remaining <= 0) completeSession();
}
function renderGarden(animate = false) {
  document.querySelector("#session-count").textContent = stats.sessions;
  document.querySelector("#streak-count").textContent = stats.streak;
  document.querySelector("#day-count").textContent = `DAY ${String(Math.min(stats.sessions + 1, 99)).padStart(2, "0")}`;
  const grown = Math.min(stats.sessions, plants.length);
  plants.forEach((plant, index) => {
    plant.classList.toggle("grown", animate && index === (grown - 1 + plants.length) % plants.length);
    plant.style.opacity = index < grown ? "1" : ".25";
  });
}
tabs.forEach(tab => tab.addEventListener("click", () => chooseMode(tab.dataset.mode)));
startButton.addEventListener("click", () => {
  if (timerId) { stopTimer(); return; }
  endAt = Date.now() + remaining * 1000;
  startButton.innerHTML = `<span class="button-icon">Ⅱ</span><span>Pause</span>`;
  timerId = setInterval(tick, 250);
});
document.querySelector("#reset-button").addEventListener("click", () => {
  stopTimer(); remaining = MODES[mode].seconds; modeLabel.textContent = MODES[mode].label;
  clockHint.textContent = MODES[mode].hint; paint();
});
renderGarden();
paint();
