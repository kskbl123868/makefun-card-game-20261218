// engine.js — Emberfall Duel rules: match state, card resolution, the
// Resonance combo, burn/shield/thorns, and the Warden AI whose planned turn
// is telegraphed to the player as an intent banner before it happens.

import { cardById, PLAYER_DECK_RECIPE, WARDEN_DECK_RECIPE } from "./cards.js";

export const START_HP = 30;
export const HAND_SIZE = 5;
export const RESONANCE_BONUS = 3;

// Small deterministic RNG so ?seed= replays the same duel (and screenshots
// can stage the exact same table every time).
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildDeck(recipe, rng) {
  const deck = [];
  for (const [id, copies] of recipe) for (let i = 0; i < copies; i++) deck.push(cardById(id));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function makeFighter(name, title, recipe, rng, hp = START_HP, energyBonus = 0) {
  return {
    name, title, hp, maxHp: hp, shield: 0, burn: 0, thorns: 0, energyBonus,
    energy: 0, maxEnergy: 3, hand: [], deck: buildDeck(recipe, rng), discard: [],
    board: [], suitsPlayed: {}, hurtFlash: 0,
  };
}

export function createMatch(seed) {
  const rng = makeRng(seed);
  const state = {
    rng, round: 1, phase: "title", // title | player | enemy | over
    player: makeFighter("You", "Ember Knight", PLAYER_DECK_RECIPE, rng),
    // The Warden is the house: more life and one extra energy, balanced by
    // his hand and his whole plan being face-up for you to counter.
    enemy: makeFighter("The Warden", "Keeper of the Ashen Court", WARDEN_DECK_RECIPE, rng, 40, 1),
    intent: null, winner: null, selected: 0, lastResonance: null,
    log: ["The Ashen Court falls silent. The duel begins."],
    stats: { dealt: 0, taken: 0, cardsPlayed: 0, resonances: 0, biggestHit: 0 },
  };
  drawUpTo(state, state.player, HAND_SIZE);
  drawUpTo(state, state.enemy, HAND_SIZE);
  return state;
}

export function energyForRound(round) {
  return Math.min(3 + Math.floor((round - 1) / 2), 5);
}

export function drawUpTo(state, fighter, target) {
  while (fighter.hand.length < target) {
    if (fighter.deck.length === 0) {
      if (fighter.discard.length === 0) return;
      fighter.deck = fighter.discard;
      fighter.discard = [];
      for (let i = fighter.deck.length - 1; i > 0; i--) {
        const j = Math.floor(state.rng() * (i + 1));
        [fighter.deck[i], fighter.deck[j]] = [fighter.deck[j], fighter.deck[i]];
      }
      logLine(state, `${fighter.name} shuffles the discard pile back in.`);
    }
    fighter.hand.push(fighter.deck.pop());
  }
}

export function logLine(state, text) {
  state.log.push(text);
  if (state.log.length > 6) state.log.splice(0, state.log.length - 6);
}

// Damage goes through shield first; returns the HP actually lost.
export function dealDamage(state, target, amount, sourceName) {
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const through = amount - blocked;
  target.hp = Math.max(0, target.hp - through);
  target.hurtFlash++;
  if (target === state.enemy) {
    state.stats.dealt += through;
    state.stats.biggestHit = Math.max(state.stats.biggestHit, through);
  } else {
    state.stats.taken += through;
  }
  return { blocked, through, sourceName };
}

// Would playing this card now trigger Resonance? A second card of a suit
// already played this turn resonates; star cards resonate with anything,
// and anything resonates after a star.
export function resonanceFor(fighter, card) {
  const played = fighter.suitsPlayed;
  if (card.suit === "star") return Object.keys(played).length > 0;
  return Boolean(played[card.suit] || played.star);
}

export function canAfford(fighter, card) {
  return card.cost <= fighter.energy;
}

// Play hand[index] for `who` ("player" | "enemy"). Returns an event object
// the renderer turns into floaters and sounds, or null if illegal.
export function playCard(state, who, index) {
  const me = state[who];
  const foe = who === "player" ? state.enemy : state.player;
  const card = me.hand[index];
  if (!card || !canAfford(me, card) || state.phase === "over") return null;

  const resonates = resonanceFor(me, card);
  me.energy -= card.cost;
  me.hand.splice(index, 1);
  me.board.push(card);
  me.suitsPlayed[card.suit] = (me.suitsPlayed[card.suit] || 0) + 1;
  if (who === "player") state.stats.cardsPlayed++;
  if (resonates && who === "player") state.stats.resonances++;

  const bonus = resonates ? RESONANCE_BONUS : 0;
  const event = { who, card, resonates, hits: [], notes: [] };

  if (card.dmg) {
    const total = card.dmg + bonus;
    const hit = dealDamage(state, foe, total, card.name);
    event.hits.push({ target: who === "player" ? "enemy" : "player", amount: hit.through, blocked: hit.blocked });
    event.notes.push(`${me.name} plays ${card.name} for ${total}${hit.blocked ? ` (${hit.blocked} blocked)` : ""}.`);
    if (foe.thorns > 0 && foe.hp > 0) {
      const back = dealDamage(state, me, foe.thorns, "Thorns");
      event.hits.push({ target: who, amount: back.through, blocked: back.blocked });
      event.notes.push(`Thorns bite back for ${foe.thorns}.`);
    }
  }
  if (card.shield) {
    const gain = card.shield + (card.dmg ? 0 : bonus);
    me.shield = Math.min(24, me.shield + gain);
    event.notes.push(`${me.name} gains ${gain} shield.`);
  }
  if (card.heal) {
    const gain = card.heal + (!card.dmg && !card.shield ? bonus : 0);
    me.hp = Math.min(me.maxHp, me.hp + gain);
    event.healed = { target: who, amount: gain };
    event.notes.push(`${me.name} heals ${gain}.`);
  }
  if (card.burn) {
    foe.burn += card.burn;
    event.notes.push(`${foe.name} is Burning ${foe.burn}.`);
  }
  if (card.thorns) {
    me.thorns = Math.max(me.thorns, card.thorns);
    event.notes.push(`${me.name} grows Thorns ${me.thorns}.`);
  }
  if (card.energy) {
    me.energy += card.energy;
    event.notes.push(`${me.name} gains ${card.energy} energy.`);
  }
  if (card.draw) {
    drawUpTo(state, me, Math.min(7, me.hand.length + card.draw));
    event.notes.push(`${me.name} draws ${card.draw}.`);
  }
  if (resonates) {
    state.lastResonance = { who, suit: card.suit, round: state.round };
    event.notes.unshift(`RESONANCE! ${card.name} surges +${RESONANCE_BONUS}.`);
  }
  for (const note of event.notes) logLine(state, note);
  checkWinner(state);
  return event;
}

export function checkWinner(state) {
  if (state.phase === "over") return;
  if (state.enemy.hp <= 0) { state.winner = "player"; state.phase = "over"; }
  else if (state.player.hp <= 0) { state.winner = "enemy"; state.phase = "over"; }
  if (state.phase === "over") {
    logLine(state, state.winner === "player" ? "The Warden kneels. The Court is yours." : "Your ember gutters out.");
  }
}

// Start of a fighter's turn: burn ticks, board clears to discard, energy
// refills, hand refills.
export function beginTurn(state, who) {
  const me = state[who];
  if (me.burn > 0) {
    const hit = dealDamage(state, me, me.burn, "Burn");
    logLine(state, `${me.name} burns for ${me.burn}${hit.blocked ? ` (${hit.blocked} blocked)` : ""}.`);
    me.burn = Math.max(0, me.burn - 1);
    checkWinner(state);
    if (state.phase === "over") return;
  }
  me.discard.push(...me.board);
  me.board = [];
  me.suitsPlayed = {};
  me.maxEnergy = energyForRound(state.round) + me.energyBonus;
  me.energy = me.maxEnergy;
  drawUpTo(state, me, HAND_SIZE);
}

// The Warden's brain: greedily pick the affordable plays with the best
// score for the current situation. The same plan drives both the intent
// banner (shown during your turn) and the cards it actually plays, so the
// telegraph is honest unless you change the board first.
export function planWardenTurn(state) {
  const me = state.enemy;
  const foe = state.player;
  let energy = energyForRound(state.round) + me.energyBonus;
  const suits = {};
  const plan = [];
  const pool = me.hand.map((card, index) => ({ card, index }));

  const scoreOf = (card) => {
    let score = (card.dmg || 0) * 1.6 + (card.burn || 0) * 2.2 + (card.draw || 0) * 1.4 + (card.energy || 0) * 1.2;
    score += (card.shield || 0) * (foe.board.length > 0 || state.round > 2 ? 0.85 : 0.5);
    score += (card.heal || 0) * (me.hp <= 14 ? 1.5 : 0.45);
    score += (card.thorns || 0) * 1.1;
    if (card.dmg && foe.hp + foe.shield <= card.dmg + (resonanceFor({ suitsPlayed: suits }, card) ? RESONANCE_BONUS : 0)) score += 40;
    if (resonanceFor({ suitsPlayed: suits }, card)) score += 2.4;
    return score - card.cost * 0.35;
  };

  for (;;) {
    const affordable = pool.filter((p) => p.card.cost <= energy && !plan.includes(p));
    if (affordable.length === 0) break;
    affordable.sort((a, b) => scoreOf(b.card) - scoreOf(a.card));
    const pick = affordable[0];
    if (scoreOf(pick.card) < 1.2 && plan.length > 0) break;
    plan.push(pick);
    energy -= pick.card.cost;
    if (pick.card.energy) energy += pick.card.energy;
    suits[pick.card.suit] = (suits[pick.card.suit] || 0) + 1;
    if (plan.length >= 4) break;
  }
  return plan.map((p) => p.card);
}

export function describeIntent(state) {
  const plan = planWardenTurn(state);
  let dmg = 0, shield = 0, heal = 0, burn = 0;
  const suits = {};
  for (const card of plan) {
    const bonus = resonanceFor({ suitsPlayed: suits }, card) ? RESONANCE_BONUS : 0;
    if (card.dmg) dmg += card.dmg + bonus;
    if (card.shield) shield += card.shield + (card.dmg ? 0 : bonus);
    if (card.heal) heal += card.heal;
    if (card.burn) burn += card.burn;
    suits[card.suit] = (suits[card.suit] || 0) + 1;
  }
  const parts = [];
  if (dmg) parts.push(`Strike ${dmg}`);
  if (burn) parts.push(`Burn ${burn}`);
  if (shield) parts.push(`Shield ${shield}`);
  if (heal) parts.push(`Heal ${heal}`);
  return {
    plan,
    label: parts.length ? parts.join("  ·  ") : "Watch and wait",
    danger: dmg >= state.player.hp + state.player.shield,
  };
}

export function startPlayerTurn(state) {
  state.phase = "player";
  state.lastResonance = null;
  beginTurn(state, "player");
  if (state.phase !== "over") state.intent = describeIntent(state);
}
