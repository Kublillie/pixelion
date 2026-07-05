import { createRng, shuffle } from './rng.js';
import { CARDS, STARTER_DECK } from '../data/cards.js';
import { ENEMIES } from '../data/enemies.js';

const PLAYER_MAX_HP = 60;
const EVASION_CAP = 3;
const HAND_CAP = 10;
const LOG_CAP = 60;

function log(state, msg) {
  state.log.push(msg);
  if (state.log.length > LOG_CAP) state.log.shift();
}

// §5-2 피해 계산: 공격자 약화 ×0.75 → 대상 취약 ×1.5 → 소수점 버림 (단일 floor)
// weak/vulnerable are never applied by the Phase A sword/spear/neutral kit, but the
// multiplier stays in the pipeline since §5-2 is a required Phase A deliverable.
function applyMultipliers(dmg, attacker, target) {
  let d = dmg;
  if (attacker.weak > 0) d *= 0.75;
  if (target.vulnerable > 0) d *= 1.5;
  return Math.floor(d);
}

// §2-3 아머브레이크 수식 / 일반 방어막 차감 / 관통(방어막 무시)
function resolveDamageToDefender(defender, dmg, { pierce, armorBreak } = {}) {
  let hpDamage;
  if (pierce) {
    hpDamage = dmg;
  } else if (armorBreak) {
    const blockUsed = Math.ceil(defender.block / 2);
    hpDamage = Math.max(0, dmg - blockUsed);
    defender.block = Math.max(0, defender.block - dmg * 2);
  } else {
    hpDamage = Math.max(0, dmg - defender.block);
    defender.block = Math.max(0, defender.block - dmg);
  }
  defender.hp = Math.max(0, defender.hp - hpDamage);
  return hpDamage;
}

function drawCards(state, n) {
  const room = HAND_CAP - state.hand.length;
  const toDraw = Math.min(n, Math.max(0, room));
  for (let i = 0; i < toDraw; i++) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) break;
      state.deck = shuffle(state.discard, state.rng);
      state.discard = [];
      log(state, '버림더미를 섞어 뽑기더미로 만듭니다.');
    }
    const cardId = state.deck.shift();
    state.hand.push({ uid: state.nextUid++, cardId });
  }
}

function checkEnemyDeath(state, enemy) {
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    enemy.block = 0;
    log(state, `${enemy.name} 처치!`);
  }
  if (state.enemies.every((e) => e.dead)) {
    state.phase = 'won';
  }
}

function checkPlayerDeath(state) {
  if (state.player.hp <= 0) {
    state.player.hp = 0;
    state.phase = 'lost';
  }
}

export function createGame(enemyKey, seed = (Date.now() & 0xffffffff)) {
  const rng = createRng(seed);
  const deckIds = shuffle(STARTER_DECK, rng);
  const template = ENEMIES[enemyKey];

  const enemy = {
    key: template.key, name: template.name, trait: template.trait, boss: !!template.boss,
    maxHp: template.maxHp, hp: template.maxHp, block: 0, penStacks: 0,
    weak: 0, vulnerable: 0, turnCounter: 0, phase: 1, dead: false,
    decide: template.decide, intent: null,
  };
  enemy.intent = enemy.decide(enemy, rng);

  const state = {
    seed, rng,
    player: {
      hp: PLAYER_MAX_HP, maxHp: PLAYER_MAX_HP, energy: 3, maxEnergy: 3,
      block: 0, evasion: 0, weak: 0, vulnerable: 0, swordPlayedThisTurn: 0,
    },
    enemies: [enemy],
    deck: deckIds, hand: [], discard: [], exhaust: [],
    turnNumber: 0,
    phase: 'player',
    log: [],
    nextUid: 1,
  };
  log(state, '전투 시작!');
  startPlayerTurn(state);
  return state;
}

// §5-1 [내 턴 시작]
export function startPlayerTurn(state) {
  state.turnNumber += 1;
  state.player.block = 0; // 일반 방어막은 이번 턴 시작 직전 소멸 (§5-4). Phase A에 이월 카드 없음.
  state.player.energy = state.player.maxEnergy;
  state.player.swordPlayedThisTurn = 0;
  drawCards(state, 5);
  log(state, `--- 턴 ${state.turnNumber} 시작 ---`);
}

function cardRequiresTarget(card) {
  return card.targets === 'enemy';
}

export function canPlayCard(state, uid) {
  const handCard = state.hand.find((c) => c.uid === uid);
  if (!handCard) return false;
  const card = CARDS[handCard.cardId];
  if (card.unplayable) return false;
  return state.player.energy >= card.cost;
}

export function playCard(state, uid, targetIdx = null) {
  if (state.phase !== 'player') return false;
  const handIdx = state.hand.findIndex((c) => c.uid === uid);
  if (handIdx === -1) return false;
  const handCard = state.hand[handIdx];
  const card = CARDS[handCard.cardId];
  if (card.unplayable) return false;
  if (state.player.energy < card.cost) return false;
  if (cardRequiresTarget(card) && (targetIdx == null || !state.enemies[targetIdx] || state.enemies[targetIdx].dead)) {
    return false;
  }

  state.hand.splice(handIdx, 1);
  state.player.energy -= card.cost;

  if (card.type === 'attack') {
    const target = state.enemies[targetIdx];
    let baseDmg = card.dmg;
    if (card.counterDmg !== undefined) {
      baseDmg = target.intent && target.intent.type === 'attack' ? card.counterDmg : card.dmg;
    }
    const hits = card.hits || 1;
    for (let h = 0; h < hits; h++) {
      let dmg = baseDmg;
      if (target.penStacks) dmg += target.penStacks; // §2-2 관통상 중첩당 +1, 다단히트 히트마다 적용
      dmg = applyMultipliers(dmg, state.player, target);
      const hpDamage = resolveDamageToDefender(target, dmg, { pierce: !!card.pierce, armorBreak: !!card.armorBreak });
      log(state, `${card.name} → ${target.name}에게 ${hpDamage} 피해 (방어막 ${target.block})`);
      checkEnemyDeath(state, target);
    }
    if (card.applyPenStacks && !target.dead) {
      target.penStacks = (target.penStacks || 0) + card.applyPenStacks;
      log(state, `${target.name}에게 관통상 부여 (누적 ${target.penStacks})`);
    }
  }

  if (card.block) {
    state.player.block += card.block;
    log(state, `블록 ${card.block} 획득 (합계 ${state.player.block})`);
  }
  if (card.draw) {
    drawCards(state, card.draw);
    log(state, `카드 ${card.draw}장 드로우`);
  }

  if (handCard.cardId === 'curse') {
    state.exhaust.push(handCard.cardId);
  } else {
    state.discard.push(handCard.cardId);
  }

  return true;
}

// §5-1 [내 턴 종료] → [적 페이즈]
export function endPlayerTurn(state) {
  if (state.phase !== 'player') return;

  for (const handCard of state.hand) {
    if (handCard.cardId === 'curse') {
      state.exhaust.push(handCard.cardId); // 저주는 소멸 (§5-1 step5)
    } else {
      state.discard.push(handCard.cardId);
    }
  }
  state.hand = [];

  state.phase = 'enemy';
  runEnemyPhase(state);
}

function executeIntent(state, enemy) {
  const intent = enemy.intent;
  if (!intent) return;

  if (intent.type === 'attack') {
    const hits = intent.hits || 1;
    for (let h = 0; h < hits; h++) {
      if (state.player.evasion > 0) {
        state.player.evasion--;
        log(state, `회피! 공격 무효화 (남은 회피 ${state.player.evasion})`);
        continue;
      }
      const dmg = applyMultipliers(intent.value, enemy, state.player);
      const hpDamage = resolveDamageToDefender(state.player, dmg, {});
      log(state, `${enemy.name}의 공격 → 플레이어 ${hpDamage} 피해`);
      checkPlayerDeath(state);
      if (state.phase === 'lost') return;
    }
  } else if (intent.type === 'block') {
    enemy.block += intent.value;
    log(state, `${enemy.name} 블록 ${intent.value} 획득`);
  } else if (intent.type === 'curse') {
    state.discard.push('curse');
    log(state, `${enemy.name}이(가) 저주 카드를 버림더미에 삽입`);
  } else if (intent.type === 'heal') {
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + intent.value);
    log(state, `${enemy.name} 회복 ${intent.value}`);
  } else if (intent.type === 'transition') {
    log(state, `${enemy.name}: 전환 준비! (다음 턴부터 페이즈 2)`);
  }
}

function runEnemyPhase(state) {
  for (const enemy of state.enemies) {
    if (enemy.dead) continue;
    enemy.block = 0; // 적 방어막은 그 적 행동 직전 소멸 (§5-1 step8)
    executeIntent(state, enemy);
    if (state.phase === 'lost') return;
  }

  // §5-1 [정산]: 임시 회피 소멸, 다음 의도 산출
  state.player.evasion = 0;
  for (const enemy of state.enemies) {
    if (!enemy.dead) enemy.intent = enemy.decide(enemy, state.rng);
  }

  if (state.phase !== 'won' && state.phase !== 'lost') {
    state.phase = 'player';
    startPlayerTurn(state);
  }
}

// dev-only helper to exercise the §5-5 evasion-stack rule without a 궁/신발/갑주 card in the Phase A kit
export function debugGrantEvasion(state, n = 1) {
  state.player.evasion = Math.min(EVASION_CAP, state.player.evasion + n);
  log(state, `[디버그] 회피 스택 +${n} (합계 ${state.player.evasion})`);
}

export function cardDef(cardId) {
  return CARDS[cardId];
}
