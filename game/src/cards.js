// Lanternfall card pool: four suits, creatures and spells, all original names.
// Ember ♥ burns, Tide ♠ draws, Thorn ♣ mends, Star ♦ shines.
export const SUITS = {
  ember: { glyph: '♥', label: 'Ember' },
  tide: { glyph: '♠', label: 'Tide' },
  thorn: { glyph: '♣', label: 'Thorn' },
  star: { glyph: '♦', label: 'Star' },
};

// [name, suit, cost, attack, health, text] — attack/health null means a spell.
const POOL = [
  ['Cinder Fox', 'ember', 1, 2, 1, 'Quick paws, quicker sparks.'],
  ['Lantern Imp', 'ember', 2, 3, 2, 'It lights what it should not.'],
  ['Ember Knight', 'ember', 3, 4, 3, 'Her plume never goes out.'],
  ['Ashwing Roc', 'ember', 5, 6, 5, 'The sky remembers fire.'],
  ['Pyre Duchess', 'ember', 6, 7, 6, 'She dances on the coals.'],
  ['Puddle Sprite', 'tide', 1, 1, 2, 'Small rain, big opinions.'],
  ['Tide Serpent', 'tide', 3, 3, 4, 'It counts waves like coins.'],
  ['Harbour Wraith', 'tide', 4, 5, 4, 'Fog with a grudge.'],
  ['Deepwater Queen', 'tide', 6, 6, 8, 'The tide kneels to her.'],
  ['Thorn Squire', 'thorn', 1, 1, 3, 'Brave, green, slightly prickly.'],
  ['Bramble Dryad', 'thorn', 2, 2, 4, 'The hedge that hugs back.'],
  ['Mossback Bear', 'thorn', 4, 4, 6, 'A hill that learned to walk.'],
  ['Old Rootfather', 'thorn', 7, 8, 9, 'Older than the lanterns.'],
  ['Star Moth', 'star', 1, 2, 2, 'Drawn to every bright thing.'],
  ['Comet Herald', 'star', 3, 4, 4, 'News travels at comet speed.'],
  ['Moonlit Duelist', 'star', 4, 6, 3, 'She fences by moonlight.'],
  ['The First Lantern', 'star', 8, 9, 9, 'It lit the table. It can end it.'],
  // Spells: [name, suit, cost, null, null, text, effect, amount]
  ['Kindle Bolt', 'ember', 2, null, null, 'Deal 3 damage to Vesper.', 'bolt', 3],
  ['Wildfire', 'ember', 5, null, null, 'Deal 3 damage to all her creatures.', 'wildfire', 3],
  ['Second Tide', 'tide', 2, null, null, 'Draw 2 cards.', 'draw', 2],
  ['Undertow', 'tide', 3, null, null, 'Deal 4 damage to a creature.', 'smite', 4],
  ['Thorn Salve', 'thorn', 2, null, null, 'Restore 5 hearts to you.', 'mend', 5],
  ['Overgrowth', 'thorn', 3, null, null, 'Your creatures gain +1/+2.', 'grow', 1],
  ['Starfall', 'star', 4, null, null, 'Deal 5 damage to Vesper.', 'bolt', 5],
  ['Lantern Wish', 'star', 3, null, null, 'Draw 2, restore 3 hearts.', 'wish', 2],
];

let uid = 0;
export function makeCard(def) {
  const [name, suit, cost, atk, hp, text, effect, amount] = def;
  return {
    uid: ++uid, name, suit, cost, text,
    kind: atk === null ? 'spell' : 'creature',
    atk: atk ?? 0, hp: hp ?? 0, maxHp: hp ?? 0,
    effect: effect ?? null, amount: amount ?? 0, ready: false,
  };
}
export function cardByName(name) {
  return makeCard(POOL.find((d) => d[0] === name));
}
// A shuffled deck: two copies of the cheap and mid cards, one of the giants.
export function buildDeck(shuffle) {
  const deck = [];
  for (const def of POOL) {
    deck.push(makeCard(def));
    if (def[2] <= 4) deck.push(makeCard(def));
  }
  return shuffle(deck);
}
