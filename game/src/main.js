// Lanternfall — duel flow: turns, playing cards, attacks, Madame Vesper's AI,
// win/loss, keyboard shortcuts, and ?shot=N screenshot states.
import { SUITS, buildDeck, cardByName } from './cards.js';
import { Sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const sfx = new Sfx();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

let G = null;       // game state
let gameId = 0;     // invalidates pending AI steps after a restart
let started = false;
let helpReturn = false;

function newSide() {
  return { hp: 24, mana: 0, maxMana: 0, deck: buildDeck(shuffle), hand: [], board: [] };
}
function draw(side, n = 1) {
  for (let i = 0; i < n; i++) {
    if (side.deck.length === 0) { side.hp -= 2; log('An empty deck bites for 2 hearts!'); continue; }
    if (side.hand.length < 8) side.hand.push(side.deck.pop());
  }
}
function log(msg) { $('log').textContent = msg; }
function floater(text, xPct, yPct, cls = '') {
  const el = document.createElement('div');
  el.className = 'floater ' + cls; el.textContent = text;
  el.style.left = xPct + '%'; el.style.top = yPct + '%';
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

function newGame() {
  gameId++;
  G = { me: newSide(), foe: newSide(), turn: 'me', round: 1, selected: null, pendingSmite: -1, over: false };
  draw(G.me, 4); draw(G.foe, 4);
  G.me.maxMana = 1; G.me.mana = 1;
  log('The lanterns are lit. Play a card, challenger.');
  render();
}

function cardEl(card, opts = {}) {
  const el = document.createElement('div');
  el.className = 'card' + (card.kind === 'spell' ? ' spell' : '');
  const suit = SUITS[card.suit];
  el.innerHTML =
    `<div class="cost" title="Costs ${card.cost} light">${card.cost}</div>` +
    `<div class="cname">${card.name}</div>` +
    `<div class="art ${card.suit}">${suit.glyph}</div>` +
    `<div class="ctext">${card.text}</div>` +
    (card.kind === 'creature'
      ? `<div class="stats"><span class="atk" title="Attack">⚔ ${card.atk}</span><span class="hpn" title="Health">♥ ${card.hp}</span></div>`
      : `<div class="stats">✦ ${suit.label} spell</div>`);
  if (card.hp < card.maxHp) el.classList.add('hurt');
  if (opts.fan !== undefined) el.style.transform = `rotate(${opts.fan}deg) translateY(${Math.abs(opts.fan) * 1.1}px)`;
  return el;
}

function render() {
  const { me, foe } = G;
  $('my-hp').textContent = `♥ ${Math.max(0, me.hp)}`;
  $('opp-hp').textContent = `♥ ${Math.max(0, foe.hp)}`;
  const gems = (s) => '◆'.repeat(s.mana) + '◇'.repeat(Math.max(0, s.maxMana - s.mana)) + ` ${s.mana}/${s.maxMana} light`;
  $('my-mana').textContent = gems(me);
  $('opp-mana').textContent = gems(foe);
  $('my-deck').textContent = `deck ${me.deck.length} · hand ${me.hand.length}`;
  $('opp-deck').textContent = `deck ${foe.deck.length} · hand ${foe.hand.length}`;
  $('turn-banner').textContent = G.over ? 'The duel is decided'
    : G.turn === 'me' ? `☀ Your turn · round ${G.round}` : `☾ Vesper's turn · round ${G.round}`;
  $('btn-end').disabled = G.turn !== 'me' || G.over || !started;

  // Opponent hand: face-down backs, fanned.
  const oh = $('opp-hand'); oh.innerHTML = '';
  foe.hand.slice(0, 8).forEach((_, i, arr) => {
    const back = document.createElement('div');
    back.className = 'card back';
    back.innerHTML = '<div class="bmoon">☾</div><div class="bname">LANTERNFALL</div>';
    back.style.transform = `rotate(${(i - (arr.length - 1) / 2) * 5}deg) translateY(${Math.abs(i - (arr.length - 1) / 2) * 3}px)`;
    oh.appendChild(back);
  });

  // Boards.
  const renderBoard = (el, side, mine) => {
    el.innerHTML = '';
    side.board.forEach((card) => {
      const c = cardEl(card);
      if (mine && G.turn === 'me' && card.ready && !G.over) c.classList.add('ready');
      if (mine && !card.ready) c.classList.add('tired');
      if (G.selected === card.uid) c.classList.add('selected');
      if (!mine && (G.selected !== null || G.pendingSmite >= 0)) c.classList.add('targetable');
      c.onclick = () => (mine ? clickMyCreature(card) : clickFoeCreature(card));
      el.appendChild(c);
    });
    for (let i = side.board.length; i < 5; i++) {
      const slot = document.createElement('div');
      slot.className = 'empty-slot'; slot.textContent = '✦';
      el.appendChild(slot);
    }
  };
  renderBoard($('opp-board'), foe, false);
  renderBoard($('my-board'), me, true);
  $('opp-hero').classList.toggle('targetable', G.selected !== null && !G.over);

  // My hand.
  const mh = $('my-hand'); mh.innerHTML = '';
  me.hand.forEach((card, i, arr) => {
    const c = cardEl(card, { fan: (i - (arr.length - 1) / 2) * 3 });
    const playable = G.turn === 'me' && !G.over && card.cost <= me.mana &&
      (card.kind === 'spell' || me.board.length < 5);
    c.classList.add(playable ? 'playable' : 'unplayable');
    c.title = `${card.name} — ${card.text} (key ${i + 1})`;
    c.onclick = () => playCard(i);
    mh.appendChild(c);
  });
}

function cleanup() {
  for (const side of [G.me, G.foe]) {
    const dead = side.board.filter((c) => c.hp <= 0);
    if (dead.length) log(`${dead.map((c) => c.name).join(', ')} ${dead.length > 1 ? 'fall' : 'falls'} from the table.`);
    side.board = side.board.filter((c) => c.hp > 0);
  }
  if (!G.over && (G.me.hp <= 0 || G.foe.hp <= 0)) endGame(G.foe.hp <= 0);
}
function hurtHero(side, dmg, mine) {
  side.hp -= dmg;
  floater(`−${dmg} ♥`, mine ? 16 : 16, mine ? 72 : 16, 'bad');
  const hero = $(mine ? 'my-hero' : 'opp-hero');
  hero.classList.remove('shake'); void hero.offsetWidth; hero.classList.add('shake');
  sfx.hurt();
}

function playCard(i) {
  if (!started || G.turn !== 'me' || G.over) return;
  const card = G.me.hand[i];
  if (!card) return;
  if (card.cost > G.me.mana) { log(`Not enough light — ${card.name} costs ${card.cost}.`); return; }
  if (card.kind === 'creature' && G.me.board.length >= 5) { log('Your side of the table is full.'); return; }
  if (card.effect === 'smite' && G.foe.board.length === 0) { log('Undertow needs an enemy creature to drag down.'); return; }
  G.me.mana -= card.cost;
  G.me.hand.splice(i, 1);
  G.selected = null;
  if (card.kind === 'creature') {
    card.ready = false; // summoning sickness: it attacks next turn
    G.me.board.push(card);
    log(`You summon ${card.name} (${card.atk}⚔ / ${card.hp}♥). It readies next turn.`);
    sfx.playCard();
  } else if (card.effect === 'smite') {
    G.pendingSmite = card.amount;
    log('Undertow rises — click an enemy creature to deal 4 damage.');
    sfx.spell();
  } else {
    castSpell(card, G.me, G.foe, true);
  }
  cleanup(); render();
}

function castSpell(card, self, enemy, mine) {
  const who = mine ? 'You cast' : 'Vesper casts';
  sfx.spell();
  switch (card.effect) {
    case 'bolt':
      log(`${who} ${card.name} — ${card.amount} damage ${mine ? 'to Vesper' : 'to you'}!`);
      hurtHero(enemy, card.amount, !mine); break;
    case 'wildfire':
      log(`${who} ${card.name} — every opposing creature burns for ${card.amount}!`);
      enemy.board.forEach((c) => { c.hp -= card.amount; }); break;
    case 'draw':
      log(`${who} ${card.name} and draw${mine ? '' : 's'} ${card.amount} cards.`);
      draw(self, card.amount); sfx.draw(); break;
    case 'mend':
      self.hp = Math.min(30, self.hp + card.amount);
      log(`${who} ${card.name}, restoring ${card.amount} hearts.`);
      floater(`+${card.amount} ♥`, 16, mine ? 72 : 16, 'good'); sfx.mend(); break;
    case 'grow':
      log(`${who} ${card.name} — ${mine ? 'your' : 'her'} creatures gain +1⚔/+2♥.`);
      self.board.forEach((c) => { c.atk += 1; c.hp += 2; c.maxHp += 2; }); break;
    case 'wish':
      self.hp = Math.min(30, self.hp + 3);
      draw(self, card.amount);
      log(`${who} ${card.name}: draw 2, restore 3 hearts.`);
      floater('+3 ♥', 16, mine ? 72 : 16, 'good'); sfx.mend(); break;
    case 'smite': // AI casts it directly on the biggest threat
      if (enemy.board.length) {
        const target = enemy.board.reduce((a, b) => (b.atk > a.atk ? b : a));
        target.hp -= card.amount;
        log(`${who} ${card.name} on ${target.name} for ${card.amount}.`);
      }
      break;
  }
}

function clickMyCreature(card) {
  if (!started || G.turn !== 'me' || G.over) return;
  if (!card.ready) { log(`${card.name} is still catching its breath — ready next turn.`); return; }
  G.selected = G.selected === card.uid ? null : card.uid;
  if (G.selected) log(`${card.name} (${card.atk}⚔) — now click an enemy creature or Vesper herself.`);
  render();
}
function attack(attacker, targetCard, targetSide, targetIsMe) {
  sfx.attack();
  if (targetCard) {
    targetCard.hp -= attacker.atk;
    attacker.hp -= targetCard.atk;
    log(`${attacker.name} strikes ${targetCard.name} — both take the blow.`);
    floater(`−${attacker.atk}`, 50, targetIsMe ? 58 : 34, 'bad');
  } else {
    log(`${attacker.name} lunges past the board for ${attacker.atk} damage!`);
    hurtHero(targetSide, attacker.atk, targetIsMe);
  }
  attacker.ready = false;
  cleanup();
}
function clickFoeCreature(card) {
  if (G.pendingSmite >= 0) {
    card.hp -= G.pendingSmite;
    log(`Undertow drags ${card.name} down for ${G.pendingSmite}.`);
    G.pendingSmite = -1; sfx.attack();
    cleanup(); render(); return;
  }
  const attacker = G.me.board.find((c) => c.uid === G.selected);
  if (!attacker) return;
  G.selected = null;
  attack(attacker, card, G.foe, false);
  render();
}
$('opp-hero').onclick = () => {
  const attacker = G.me.board.find((c) => c.uid === G.selected);
  if (!attacker || G.turn !== 'me' || G.over) return;
  G.selected = null;
  attack(attacker, null, G.foe, false);
  render();
};

async function endTurn() {
  if (!started || G.turn !== 'me' || G.over) return;
  const id = gameId;
  G.turn = 'foe'; G.selected = null; G.pendingSmite = -1;
  log('You dim your lantern. Vesper smiles…');
  render();
  await sleep(750); if (id !== gameId) return;
  // Vesper's turn: grow light, draw, play greedily, then attack.
  const foe = G.foe, me = G.me;
  foe.maxMana = Math.min(8, foe.maxMana + 1);
  foe.mana = foe.maxMana;
  draw(foe, 1);
  foe.board.forEach((c) => { c.ready = true; });
  render();
  await sleep(650); if (id !== gameId || G.over) return;
  let played = true;
  while (played && !G.over) {
    played = false;
    const options = foe.hand
      .map((card, i) => ({ card, i }))
      .filter(({ card }) => card.cost <= foe.mana &&
        (card.kind === 'spell' || foe.board.length < 5) &&
        !(card.effect === 'smite' && me.board.length === 0) &&
        !(card.effect === 'mend' && foe.hp > 18) &&
        !(card.effect === 'grow' && foe.board.length === 0) &&
        !(card.effect === 'wildfire' && me.board.length === 0))
      .sort((a, b) => b.card.cost - a.card.cost);
    if (options.length) {
      const { card, i } = options[0];
      foe.mana -= card.cost;
      foe.hand.splice(i, 1);
      if (card.kind === 'creature') {
        card.ready = false; foe.board.push(card);
        log(`Vesper summons ${card.name} (${card.atk}⚔ / ${card.hp}♥).`);
        sfx.playCard();
      } else castSpell(card, foe, me, false);
      cleanup(); render();
      played = true;
      await sleep(800); if (id !== gameId) return;
    }
  }
  for (const attacker of [...foe.board]) {
    if (G.over || id !== gameId) return;
    if (!attacker.ready || attacker.hp <= 0) continue;
    const lethal = me.hp <= attacker.atk;
    const goodTrade = me.board
      .filter((c) => attacker.atk >= c.hp && c.atk < attacker.hp)
      .sort((a, b) => b.atk - a.atk)[0];
    const bigThreat = me.board.filter((c) => c.atk >= 5).sort((a, b) => b.atk - a.atk)[0];
    if (!lethal && goodTrade) attack(attacker, goodTrade, me, true);
    else if (!lethal && bigThreat && Math.random() < 0.6) attack(attacker, bigThreat, me, true);
    else attack(attacker, null, me, true);
    render();
    await sleep(850); if (id !== gameId) return;
  }
  if (G.over) return;
  G.round++;
  G.turn = 'me';
  me.maxMana = Math.min(8, me.maxMana + 1);
  me.mana = me.maxMana;
  draw(me, 1);
  me.board.forEach((c) => { c.ready = true; });
  log(`Round ${G.round} — your light refills to ${me.mana}. The table is yours.`);
  sfx.turn();
  render();
}

function showOverlay(title, sub, text, button) {
  $('ov-rules').style.display = '';
  $('ov-title').textContent = title;
  $('ov-sub').textContent = sub;
  $('ov-text').textContent = text;
  $('btn-start').textContent = button;
  $('overlay').classList.add('show');
}
function endGame(won) {
  G.over = true;
  setTimeout(() => { $('ov-rules').style.display = 'none'; }, 0);
  render();
  if (won) {
    sfx.win();
    showOverlay('☀ VICTORY', 'The last lantern is yours',
      `Madame Vesper bows over the felt and slides the lantern across. You win in round ${G.round} with ${Math.max(0, G.me.hp)} hearts to spare — the Four Suits answer to you tonight.`,
      'Duel Again');
  } else {
    sfx.lose();
    showOverlay('☾ DEFEAT', 'Vesper keeps the lantern',
      `Your last heart gutters out in round ${G.round}. Madame Vesper trims the wick, reshuffles with a smile, and waits — the table is always open for a rematch.`,
      'Try Again');
  }
}

// Screenshot states (?shot=N): genuine dealt positions, no compositing.
function shotState(n) {
  started = true;
  newGame();
  const me = G.me, foe = G.foe;
  const put = (side, name, ready = true, hpDelta = 0) => {
    const c = cardByName(name); c.ready = ready; c.hp += hpDelta; side.board.push(c); return c;
  };
  if (n === 2) { // title over a fresh table
    showOverlay('LANTERNFALL', 'Duel of the Four Suits',
      'Madame Vesper keeps the last lit table in the city. Spend lantern-light to summon Ember, Tide, Thorn and Star creatures, trade blows across the felt, and snuff her 24 hearts before she snuffs yours.',
      'Light the Lanterns — Duel!');
    render(); return;
  }
  $('overlay').classList.remove('show');
  me.hand = ['Ember Knight', 'Kindle Bolt', 'Starfall', 'Bramble Dryad', 'Second Tide'].map(cardByName);
  foe.hand = ['x', 'x', 'x', 'x', 'x'].map(() => cardByName('Star Moth'));
  me.board = []; foe.board = [];
  put(me, 'Cinder Fox'); put(me, 'Tide Serpent', true, -1); put(me, 'Moonlit Duelist'); put(me, 'Star Moth');
  put(foe, 'Lantern Imp'); put(foe, 'Mossback Bear', true, -2); put(foe, 'Harbour Wraith'); put(foe, 'Thorn Squire');
  me.hp = 19; foe.hp = 16; me.maxMana = 5; me.mana = 5; foe.maxMana = 5; foe.mana = 1;
  G.round = 5; G.turn = 'me';
  log('Round 5 — your Duelist is ready. Strike Vesper, or trade into her Bear?');
  if (n === 3) { foe.hp = 0; me.hp = 12; render(); endGame(true); return; }
  if (n === 4) { me.hp = 0; foe.hp = 9; render(); endGame(false); return; }
  render();
}

$('btn-start').onclick = () => { sfx.ensure(); $('overlay').classList.remove('show'); if (helpReturn && started && !G.over) { helpReturn = false; return; } helpReturn = false; started = true; newGame(); };
$('btn-end').onclick = endTurn;
$('btn-restart').onclick = () => { started = true; $('overlay').classList.remove('show'); newGame(); };
$('btn-mute').onclick = () => { sfx.muted = !sfx.muted; $('btn-mute').textContent = sfx.muted ? '✕ Muted' : '♪ Sound'; };
$('btn-help').onclick = () => { helpReturn = true; showOverlay('LANTERNFALL', 'How to duel',
  'Each turn your lantern-light grows by 1 (max 8) and refills. Click a glowing card to play it: creatures wait a turn, then click one and click an enemy creature or Vesper to attack — creatures strike back. Spells burn, draw, mend and grow. First to snuff the other\'s 24 hearts wins; an empty deck bites for 2.',
  started ? 'Back to the Table' : 'Light the Lanterns — Duel!'); };
document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '7') playCard(Number(e.key) - 1);
  else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if ($('overlay').classList.contains('show')) $('btn-start').click(); else endTurn(); }
  else if (e.key === 'm' || e.key === 'M') $('btn-mute').click();
  else if (e.key === 'r' || e.key === 'R') $('btn-restart').click();
  else if (e.key === 'h' || e.key === 'H') $('btn-help').click();
  else if (e.key === 'Escape') { G.selected = null; G.pendingSmite = -1; render(); }
});

const shot = new URLSearchParams(location.search).get('shot');
if (shot) shotState(Number(shot));
else { newGame(); } // title overlay sits over a dealt table
