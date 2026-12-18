// main.js — Emberfall Duel boot and input: mouse clicks, full keyboard play,
// the animated Warden turn, overlays, and deterministic ?shot= staging used
// to take the entry's screenshots of real rendered states.

import { cardById } from "./cards.js";
import {
  createMatch, playCard, beginTurn, startPlayerTurn, describeIntent, logLine,
} from "./engine.js";
import {
  renderTable, showTitle, showHelp, showEnd, hideOverlay, spawnFloater, shakePanel,
} from "./render.js";
import {
  playCardSound, hitSound, healSound, dealSound, turnSound, winSound, loseSound,
  setMuted, isMuted,
} from "./sound.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
let state = createMatch(seed);
let helpOpen = false;
let enemyTimer = null;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function refresh() {
  renderTable(state);
  document.querySelectorAll("#player-hand .card").forEach((el) => {
    el.addEventListener("click", () => tryPlay(Number(el.dataset.index)));
    el.addEventListener("mouseenter", () => {
      if (state.phase === "player") { state.selected = Number(el.dataset.index); markSelected(); }
    });
  });
}

function markSelected() {
  document.querySelectorAll("#player-hand .card").forEach((el, i) => {
    el.classList.toggle("card-selected", state.phase === "player" && i === state.selected);
  });
}

function showEventFx(event) {
  playCardSound(event.card.suit, event.resonates);
  for (const hit of event.hits) {
    if (hit.amount > 0) { spawnFloater(hit.target, `-${hit.amount} ♥`, "damage"); shakePanel(hit.target); hitSound(hit.amount >= 8); }
    if (hit.blocked > 0) spawnFloater(hit.target, `⛨ ${hit.blocked} blocked`, "blocked");
  }
  if (event.healed) { spawnFloater(event.healed.target, `+${event.healed.amount} ♥`, "heal"); healSound(); }
}

function finishIfOver() {
  if (state.phase !== "over") return false;
  refresh();
  setTimeout(() => {
    showEnd(state);
    if (state.winner === "player") winSound(); else loseSound();
    const again = document.getElementById("again-btn");
    if (again) again.addEventListener("click", newDuel);
  }, 650);
  return true;
}

function tryPlay(index) {
  if (state.phase !== "player" || helpOpen) return;
  const card = state.player.hand[index];
  if (!card) return;
  if (card.cost > state.player.energy) {
    logLine(state, `Not enough energy for ${card.name} (cost ${card.cost}, you have ${state.player.energy}).`);
    refresh();
    return;
  }
  const event = playCard(state, "player", index);
  state.selected = Math.min(state.selected, Math.max(0, state.player.hand.length - 1));
  refresh();
  if (event) showEventFx(event);
  finishIfOver();
}

async function endTurn() {
  if (state.phase !== "player" || helpOpen) return;
  state.phase = "enemy";
  state.intent = null;
  refresh();
  turnSound();
  await sleep(620);

  beginTurn(state, "enemy");
  refresh();
  if (finishIfOver()) return;
  await sleep(520);

  // The Warden plays the plan it telegraphed, re-checked against its hand.
  for (let guard = 0; guard < 6; guard++) {
    const plan = describeIntent(state).plan;
    if (plan.length === 0) break;
    const index = state.enemy.hand.indexOf(plan[0]);
    if (index === -1) break;
    const event = playCard(state, "enemy", index);
    if (!event) break;
    refresh();
    showEventFx(event);
    if (finishIfOver()) return;
    await sleep(780);
  }

  state.round++;
  startPlayerTurn(state);
  state.selected = 0;
  refresh();
  dealSound();
  if (!finishIfOver() && state.intent && state.intent.danger) {
    logLine(state, "The Warden's next strike is lethal — shield, heal, or finish him!");
    refresh();
  }
}

function newDuel() {
  if (enemyTimer) clearTimeout(enemyTimer);
  state = createMatch(Math.floor(Math.random() * 1e9));
  helpOpen = false;
  hideOverlay();
  startPlayerTurn(state);
  refresh();
  dealSound();
}

function startFromTitle() {
  hideOverlay();
  startPlayerTurn(state);
  refresh();
  dealSound();
}

function toggleHelp() {
  if (helpOpen) {
    helpOpen = false;
    if (state.phase === "title") showTitle(), wireTitle();
    else if (state.phase === "over") { showEnd(state); wireEnd(); }
    else hideOverlay();
  } else {
    helpOpen = true;
    showHelp();
    document.getElementById("close-help-btn").addEventListener("click", toggleHelp);
  }
}

function wireTitle() {
  const btn = document.getElementById("start-btn");
  if (btn) btn.addEventListener("click", startFromTitle);
}
function wireEnd() {
  const btn = document.getElementById("again-btn");
  if (btn) btn.addEventListener("click", newDuel);
}

document.getElementById("end-turn-btn").addEventListener("click", endTurn);
document.getElementById("help-btn").addEventListener("click", toggleHelp);
document.getElementById("restart-btn").addEventListener("click", newDuel);
document.getElementById("sound-btn").addEventListener("click", (e) => {
  setMuted(!isMuted());
  e.currentTarget.textContent = isMuted() ? "♪ Sound off" : "♪ Sound on";
});

window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (key === "h") { toggleHelp(); return; }
  if (key === "m") { document.getElementById("sound-btn").click(); return; }
  if (helpOpen) { if (key === "escape") toggleHelp(); return; }
  if (state.phase === "title") {
    if (key === "enter" || key === " ") { e.preventDefault(); startFromTitle(); }
    return;
  }
  if (state.phase === "over") {
    if (key === "r" || key === "enter") newDuel();
    return;
  }
  if (key === "r") { newDuel(); return; }
  if (state.phase !== "player") return;
  if (key === " " || key === "e") { e.preventDefault(); endTurn(); }
  else if (key === "arrowright" || key === "d") {
    state.selected = Math.min(state.player.hand.length - 1, state.selected + 1); markSelected();
  } else if (key === "arrowleft" || key === "a") {
    state.selected = Math.max(0, state.selected - 1); markSelected();
  } else if (key === "enter") tryPlay(state.selected);
  else if (/^[1-7]$/.test(key)) tryPlay(Number(key) - 1);
});

// ---- deterministic staging for screenshots (?shot=title|table|win|loss) ----
// These build real match states through the same engine and renderer a
// player sees; they only choose the hands and totals so the cover shot
// shows a full mid-duel table every time.
function stageHands(playerIds, enemyIds) {
  state.player.hand = playerIds.map(cardById);
  state.enemy.hand = enemyIds.map(cardById);
}

function stageTable() {
  state.round = 4;
  state.player.hp = 23; state.player.shield = 6; state.player.thorns = 3;
  state.enemy.hp = 18; state.enemy.shield = 4; state.enemy.burn = 2;
  stageHands(
    ["ember-sovereign", "granite-aegis", "storm-dancer", "deep-current", "zephyr-cut"],
    ["ashen-hound", "quake-ram", "mist-veil", "cinder-dart", "cyclone-herald"],
  );
  state.player.board = [cardById("cinder-dart"), cardById("kindling")];
  state.player.suitsPlayed = { ember: 2 };
  state.enemy.board = [cardById("granite-aegis"), cardById("pebble-toss")];
  state.player.maxEnergy = 4; state.player.energy = 3;
  state.enemy.maxEnergy = 4; state.enemy.energy = 4;
  state.stats = { dealt: 16, taken: 7, cardsPlayed: 9, resonances: 2, biggestHit: 9 };
  state.log = [
    "The Warden gains 8 shield.",
    "RESONANCE! Kindling surges +3.",
    "You play Kindling for 5 (4 blocked).",
  ];
  state.phase = "player";
  state.selected = 0;
  state.lastResonance = { who: "player", suit: "ember", round: 4 };
  state.intent = describeIntent(state);
  hideOverlay();
  refresh();
}

function stageEnd(won) {
  stageTable();
  state.lastResonance = null;
  if (won) { state.enemy.hp = 0; state.enemy.shield = 0; state.player.hp = 14; state.winner = "player"; }
  else { state.player.hp = 0; state.player.shield = 0; state.enemy.hp = 9; state.winner = "enemy"; }
  state.phase = "over";
  state.round = won ? 7 : 6;
  state.stats = { dealt: won ? 34 : 21, taken: won ? 16 : 30, cardsPlayed: 17, resonances: 4, biggestHit: 14 };
  refresh();
  showEnd(state);
  wireEnd();
}

const shot = params.get("shot");
if (shot) document.body.classList.add("shot"); // freeze deal/pop animations for a clean render
if (shot === "table") stageTable();
else if (shot === "win") stageEnd(true);
else if (shot === "loss") stageEnd(false);
else {
  // Title screen over a dealt, waiting table.
  state.phase = "title";
  state.intent = describeIntent(state);
  refresh();
  showTitle();
  wireTitle();
}
