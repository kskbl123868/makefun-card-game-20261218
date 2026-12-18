// render.js — draws the whole table from match state: fighter panels with
// life totals, both hands face-up, played cards, the intent banner, the
// battle log, and the title / help / win / loss overlays.

import { SUITS } from "./cards.js";
import { canAfford, resonanceFor } from "./engine.js";

const $ = (id) => document.getElementById(id);

export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const classes = ["card", `suit-${card.suit}`, `rarity-${card.rarity}`];
  if (opts.small) classes.push("card-small");
  if (opts.board) classes.push("card-board");
  if (opts.selected) classes.push("card-selected");
  if (opts.unaffordable) classes.push("card-dim");
  if (opts.resonates) classes.push("card-resonant");
  if (opts.dealIndex !== undefined) classes.push("card-dealt");
  const style = opts.dealIndex !== undefined ? ` style="animation-delay:${opts.dealIndex * 90}ms"` : "";
  const hotkey = opts.hotkey ? `<span class="card-hotkey">${opts.hotkey}</span>` : "";
  const surge = opts.resonates ? `<span class="card-surge">RESONANCE +3</span>` : "";
  return `<article class="${classes.join(" ")}" data-index="${opts.index ?? ""}"${style}
      title="${card.name} — ${suit.name} suit, cost ${card.cost}. ${card.text}">
    <span class="card-cost" title="Energy cost">${card.cost}</span>
    <span class="card-suit" title="${suit.name}">${suit.glyph}</span>
    <div class="card-art"><span class="card-glyph">${card.art}</span><span class="card-suit-big">${suit.glyph}</span></div>
    <h3 class="card-name">${card.name}</h3>
    <p class="card-text">${card.text}</p>
    ${surge}${hotkey}
  </article>`;
}

function fighterPanelHtml(fighter, who, state) {
  const hpPct = Math.max(0, (fighter.hp / fighter.maxHp) * 100);
  const low = fighter.hp <= 8 ? " hp-low" : "";
  const badges = [];
  if (fighter.shield > 0) badges.push(`<span class="badge badge-shield">⛨ Shield ${fighter.shield}</span>`);
  if (fighter.burn > 0) badges.push(`<span class="badge badge-burn">♨ Burn ${fighter.burn}</span>`);
  if (fighter.thorns > 0) badges.push(`<span class="badge badge-thorns">✿ Thorns ${fighter.thorns}</span>`);
  const active = (who === "player" && state.phase === "player") || (who === "enemy" && state.phase === "enemy");
  return `<div class="fighter ${active ? "fighter-active" : ""}">
    <div class="fighter-face face-${who}">${who === "player" ? "♞" : "♜"}</div>
    <div class="fighter-main">
      <div class="fighter-name">${fighter.name} <small>${fighter.title}</small></div>
      <div class="hp-row">
        <span class="hp-heart">♥</span>
        <div class="hp-bar"><div class="hp-fill${low}" style="width:${hpPct}%"></div></div>
        <span class="hp-num${low}">${fighter.hp}<small>/${fighter.maxHp}</small></span>
      </div>
      <div class="badge-row">${badges.join("") || '<span class="badge badge-none">no shield</span>'}</div>
    </div>
  </div>`;
}

function deckHtml(fighter, label) {
  return `<div class="deck-stack"><div class="deck-back">▲</div>
    <div class="deck-count">${label}<br><b>${fighter.deck.length}</b> cards</div></div>`;
}

export function renderTable(state) {
  $("round-num").textContent = state.round;
  $("enemy-panel").innerHTML = fighterPanelHtml(state.enemy, "enemy", state);
  $("player-panel").innerHTML = fighterPanelHtml(state.player, "player", state);
  $("enemy-deck").innerHTML = deckHtml(state.enemy, "Warden deck");
  $("player-deck").innerHTML = deckHtml(state.player, "Your deck");

  $("enemy-hand").innerHTML = state.enemy.hand
    .map((card, i) => cardHtml(card, { small: true, index: i }))
    .join("") || '<div class="hand-empty">hand empty</div>';

  const yourTurn = state.phase === "player";
  $("player-hand").innerHTML = state.player.hand
    .map((card, i) => cardHtml(card, {
      index: i, hotkey: i + 1, dealIndex: i,
      selected: yourTurn && i === state.selected,
      unaffordable: yourTurn && !canAfford(state.player, card),
      resonates: yourTurn && canAfford(state.player, card) && resonanceFor(state.player, card),
    }))
    .join("") || '<div class="hand-empty">hand empty — end your turn</div>';

  $("board-enemy").innerHTML = state.enemy.board.length
    ? state.enemy.board.map((card) => cardHtml(card, { small: true, board: true })).join("")
    : '<div class="board-hint">The Warden has played nothing yet</div>';
  $("board-player").innerHTML = state.player.board.length
    ? state.player.board.map((card) => cardHtml(card, { small: true, board: true })).join("")
    : '<div class="board-hint">Cards you play land here — match a suit twice for RESONANCE +3</div>';

  const intent = $("intent-banner");
  if (state.phase === "over") {
    intent.innerHTML = state.winner === "player" ? "✦ The Warden kneels ✦" : "✦ The Court keeps its ember ✦";
    intent.className = "intent-done";
  } else if (state.intent) {
    intent.innerHTML = `<span class="intent-eye">👁 Warden intends:</span> <b>${state.intent.label}</b>` +
      (state.intent.danger ? ' <span class="intent-danger">— LETHAL! Shield or heal!</span>' : "");
    intent.className = state.intent.danger ? "intent-lethal" : "";
  } else {
    intent.textContent = "The Warden is moving…";
    intent.className = "";
  }

  const resonance = $("resonance-banner");
  if (state.lastResonance) {
    const suit = SUITS[state.lastResonance.suit];
    resonance.textContent = `${suit.glyph} RESONANCE +3 ${suit.glyph}`;
    resonance.className = "resonance-pop";
  } else {
    resonance.className = "hidden";
  }

  $("battle-log").innerHTML = state.log.slice(-3).map((line) => `<div>${line}</div>`).join("");

  const orbs = [];
  for (let i = 0; i < state.player.maxEnergy; i++) {
    orbs.push(`<span class="orb ${i < state.player.energy ? "orb-full" : "orb-spent"}">◆</span>`);
  }
  $("energy-orbs").innerHTML = `<div class="energy-label">Energy ${state.player.energy}/${state.player.maxEnergy}</div>${orbs.join("")}`;

  const endBtn = $("end-turn-btn");
  endBtn.disabled = !yourTurn;
  endBtn.innerHTML = yourTurn ? "End Turn<br><small>Space</small>" : "Warden's<br>turn…";
}

export function spawnFloater(target, text, kind) {
  const panel = $(target === "player" ? "player-panel" : "enemy-panel");
  const rect = panel.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = `floater floater-${kind}`;
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2 + (Math.random() * 60 - 30)}px`;
  el.style.top = `${rect.top + 6}px`;
  $("floaters").appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

export function shakePanel(who) {
  const panel = $(who === "player" ? "player-panel" : "enemy-panel");
  panel.classList.remove("shake");
  void panel.offsetWidth;
  panel.classList.add("shake");
}

const SUIT_LEGEND = Object.values(SUITS)
  .map((s) => `<span class="legend-suit" style="color:${s.color}">${s.glyph} ${s.name}</span> <small>${s.job}</small>`)
  .join(" &nbsp;·&nbsp; ");

export function showTitle() {
  const overlay = $("overlay");
  overlay.className = "overlay-show";
  overlay.innerHTML = `<div class="panel panel-title">
    <div class="title-fan" aria-hidden="true">
      <span class="fan-card fan-ember">▲</span><span class="fan-card fan-tide">●</span>
      <span class="fan-card fan-star">✦</span><span class="fan-card fan-stone">■</span>
      <span class="fan-card fan-gale">◆</span>
    </div>
    <h1>EMBERFALL<br>DUEL</h1>
    <p class="subtitle">Cards of the Ashen Court</p>
    <p class="title-rules">Out-duel <b>The Warden</b>: you 30 ♥, him 40 ♥. His next move is
      <b>telegraphed</b> — read it, shield it, or race him. Play two cards of one
      suit in a turn for <b>RESONANCE +3</b>.</p>
    <p class="legend">${SUIT_LEGEND}</p>
    <button id="start-btn" class="big-btn">⚔ Begin the Duel</button>
    <p class="keys-hint">Click a card or press <b>1–7</b> · <b>←→</b> select · <b>Enter</b> play ·
      <b>Space</b> end turn · <b>H</b> help · <b>M</b> mute</p>
  </div>`;
}

export function showHelp() {
  const overlay = $("overlay");
  overlay.className = "overlay-show";
  overlay.innerHTML = `<div class="panel panel-help">
    <h2>How to duel</h2>
    <ul>
      <li><b>Goal:</b> bring The Warden from 40 ♥ to 0 before he takes your 30 ♥. He also gets +1 energy — but his hand and plan are face-up.</li>
      <li><b>Energy:</b> you refill each turn (3, growing to 5). The ◆ gem on a card is its cost.</li>
      <li><b>Intent:</b> the banner shows exactly what the Warden plans next — his hand is face-up, so count his suits and counter: shield a Strike, heal through Burn, or kill him first.</li>
      <li><b>Resonance:</b> the second card of a suit you play in one turn surges <b>+3</b> (damage, shield or heal). ✦ Star cards resonate with anything.</li>
      <li><b>Shield ⛨</b> absorbs damage and stays until broken. <b>Burn ♨</b> ticks at the start of the burning fighter's turn, then fades by 1. <b>Thorns ✿</b> bite attackers back.</li>
      <li><b>Hands</b> refill to 5 each turn; discards shuffle back in, so no one ever runs dry — someone always falls.</li>
    </ul>
    <p class="legend">${SUIT_LEGEND}</p>
    <button id="close-help-btn" class="big-btn">Back to the duel</button>
    <p class="keys-hint">Keys: <b>1–7</b> play · <b>←→</b> + <b>Enter</b> · <b>Space</b> end turn · <b>H</b> help · <b>M</b> mute · <b>R</b> restart</p>
  </div>`;
}

export function showEnd(state) {
  const won = state.winner === "player";
  const overlay = $("overlay");
  overlay.className = "overlay-show";
  const embers = Array.from({ length: 26 }, (_, i) =>
    `<span class="ember-particle" style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.22}s;animation-duration:${2.4 + (i % 5) * 0.5}s"></span>`).join("");
  overlay.innerHTML = `<div class="panel panel-end ${won ? "panel-win" : "panel-loss"}">
    ${won ? `<div class="ember-field">${embers}</div>` : ""}
    <div class="end-glyph">${won ? "♛" : "♜"}</div>
    <h1>${won ? "VICTORY!" : "DEFEAT"}</h1>
    <p class="subtitle">${won
      ? "The Warden kneels. The Ashen Court — and its ember — are yours."
      : "Your ember gutters out. The Warden keeps the Court… this time."}</p>
    <div class="end-stats">
      <div><b>${state.round}</b><small>rounds</small></div>
      <div><b>${state.stats.dealt}</b><small>damage dealt</small></div>
      <div><b>${state.stats.biggestHit}</b><small>biggest hit</small></div>
      <div><b>${state.stats.resonances}</b><small>resonances</small></div>
      <div><b>${state.player.hp} ♥</b><small>your life left</small></div>
      <div><b>${state.enemy.hp} ♥</b><small>Warden life left</small></div>
    </div>
    <button id="again-btn" class="big-btn">${won ? "⚔ Duel Again" : "↻ Rise and Retry"}</button>
    <p class="keys-hint">Press <b>R</b> or <b>Enter</b> for a fresh duel</p>
  </div>`;
}

export function hideOverlay() {
  const overlay = $("overlay");
  overlay.className = "hidden";
  overlay.innerHTML = "";
}
