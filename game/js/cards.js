// cards.js — the Emberfall card pool: four suits, each with its own colour,
// shape and job, plus two wild star cards. Every card is defined once here;
// decks are built from these definitions by the engine.

export const SUITS = {
  ember: { name: "Ember", glyph: "▲", color: "#ff5a3c", deep: "#7a1e10", job: "Burn and break" },
  tide:  { name: "Tide",  glyph: "●", color: "#38b6ff", deep: "#0d3d63", job: "Heal and draw" },
  stone: { name: "Stone", glyph: "■", color: "#ffb63c", deep: "#6b4310", job: "Shield and hold" },
  gale:  { name: "Gale",  glyph: "◆", color: "#4fe08a", deep: "#14532e", job: "Strike and cycle" },
  star:  { name: "Star",  glyph: "✦", color: "#d9a7ff", deep: "#43205e", job: "Wild — resonates with any suit" },
};

// Effect fields (all optional): dmg, shield, heal, draw, burn, energy, thorns.
// "text" is what the card face prints; keep the numbers honest with the fields.
export const CARD_POOL = [
  { id: "cinder-dart",    name: "Cinder Dart",    suit: "ember", cost: 1, rarity: "common", art: "➶", dmg: 4,
    text: "Deal 4 damage." },
  { id: "ashen-hound",    name: "Ashen Hound",    suit: "ember", cost: 2, rarity: "common", art: "♞", dmg: 7,
    text: "Deal 7 damage." },
  { id: "kindling",       name: "Kindling",       suit: "ember", cost: 0, rarity: "common", art: "♨", dmg: 2, energy: 1,
    text: "Deal 2 damage. Gain 1 energy." },
  { id: "ember-sovereign", name: "Ember Sovereign", suit: "ember", cost: 3, rarity: "rare", art: "♛", dmg: 11, burn: 2,
    text: "Deal 11 damage. Burn 2." },

  { id: "raindrop",       name: "Raindrop",       suit: "tide", cost: 0, rarity: "common", art: "☂", heal: 3,
    text: "Heal 3." },
  { id: "mist-veil",      name: "Mist Veil",      suit: "tide", cost: 1, rarity: "common", art: "≋", shield: 5, draw: 1,
    text: "Gain 5 shield. Draw 1." },
  { id: "deep-current",   name: "Deep Current",   suit: "tide", cost: 2, rarity: "common", art: "∿", heal: 6, draw: 1,
    text: "Heal 6. Draw 1." },
  { id: "tidal-leviathan", name: "Tidal Leviathan", suit: "tide", cost: 3, rarity: "rare", art: "♆", dmg: 8, heal: 4,
    text: "Deal 8 damage. Heal 4." },

  { id: "pebble-toss",    name: "Pebble Toss",    suit: "stone", cost: 0, rarity: "common", art: "•", dmg: 2, shield: 2,
    text: "Deal 2 damage. Gain 2 shield." },
  { id: "granite-aegis",  name: "Granite Aegis",  suit: "stone", cost: 1, rarity: "common", art: "⛨", shield: 8,
    text: "Gain 8 shield." },
  { id: "quake-ram",      name: "Quake Ram",      suit: "stone", cost: 2, rarity: "common", art: "♜", dmg: 6, shield: 4,
    text: "Deal 6 damage. Gain 4 shield." },
  { id: "mountain-heart", name: "Mountain Heart", suit: "stone", cost: 3, rarity: "rare", art: "▲", shield: 12, heal: 3,
    text: "Gain 12 shield. Heal 3." },

  { id: "tailwind",       name: "Tailwind",       suit: "gale", cost: 0, rarity: "common", art: "༄", energy: 1, draw: 1,
    text: "Gain 1 energy. Draw 1." },
  { id: "zephyr-cut",     name: "Zephyr Cut",     suit: "gale", cost: 1, rarity: "common", art: "✂", dmg: 3, draw: 1,
    text: "Deal 3 damage. Draw 1." },
  { id: "storm-dancer",   name: "Storm Dancer",   suit: "gale", cost: 2, rarity: "common", art: "♝", dmg: 5, draw: 1,
    text: "Deal 5 damage. Draw 1." },
  { id: "cyclone-herald", name: "Cyclone Herald", suit: "gale", cost: 3, rarity: "rare", art: "☰", dmg: 9, draw: 2,
    text: "Deal 9 damage. Draw 2." },

  { id: "thorn-covenant", name: "Thorn Covenant", suit: "star", cost: 2, rarity: "rare", art: "✿", shield: 6, thorns: 3,
    text: "Gain 6 shield. Thorns 3: attackers take 3 back." },
  { id: "second-dawn",    name: "Second Dawn",    suit: "star", cost: 3, rarity: "rare", art: "☀", dmg: 5, heal: 8,
    text: "Deal 5 damage. Heal 8." },
];

export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

// Deck recipes: [cardId, copies]. The Warden's deck leans heavier so the
// telegraphed intent is worth reading; yours cycles faster.
export const PLAYER_DECK_RECIPE = [
  ["cinder-dart", 2], ["ashen-hound", 2], ["kindling", 1], ["ember-sovereign", 1],
  ["raindrop", 1], ["mist-veil", 2], ["deep-current", 2], ["tidal-leviathan", 1],
  ["pebble-toss", 1], ["granite-aegis", 2], ["quake-ram", 2], ["mountain-heart", 1],
  ["tailwind", 1], ["zephyr-cut", 2], ["storm-dancer", 2], ["cyclone-herald", 1],
  ["thorn-covenant", 1], ["second-dawn", 1],
];

export const WARDEN_DECK_RECIPE = [
  ["cinder-dart", 2], ["ashen-hound", 3], ["kindling", 1], ["ember-sovereign", 2],
  ["raindrop", 1], ["mist-veil", 1], ["deep-current", 1], ["tidal-leviathan", 2],
  ["pebble-toss", 1], ["granite-aegis", 2], ["quake-ram", 2], ["mountain-heart", 1],
  ["tailwind", 1], ["zephyr-cut", 1], ["storm-dancer", 2], ["cyclone-herald", 1],
  ["thorn-covenant", 1], ["second-dawn", 1],
];
