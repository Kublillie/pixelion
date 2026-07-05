import { CARDS } from '../data/cards.js';
import { ENEMIES, ENEMY_ORDER } from '../data/enemies.js';
import { canPlayCard } from '../engine/combat.js';

function esc(s) { return String(s); }

function intentText(intent) {
  if (!intent) return '';
  switch (intent.type) {
    case 'attack': return `⚔ 공격 ${intent.value}${intent.hits > 1 ? `×${intent.hits}` : ''}`;
    case 'block': return `🛡 방어 ${intent.value}`;
    case 'curse': return `☠ 저주 삽입`;
    case 'heal': return `✚ 회복 ${intent.value}`;
    case 'transition': return `⚡ ${intent.label}`;
    default: return '';
  }
}

function renderPicker() {
  const items = ENEMY_ORDER.map((key) => {
    const e = ENEMIES[key];
    return `
      <button class="enemy-btn${e.boss ? ' boss' : ''}" data-enemy="${key}">
        <div class="name">${esc(e.name)}${e.boss ? ' 👑' : ''}</div>
        <div class="meta">${esc(e.trait)} · HP ${e.maxHp}</div>
      </button>`;
  }).join('');

  return `
    <div class="picker">
      <h1>육장(六裝) — Phase A 전투 코어</h1>
      <div class="sub">검·창 무기 카드 / R1 일반 4종 + 오크 족장 보스 / 회피·관통상·아머브레이크 검증용</div>
      <div class="picker-grid">${items}</div>
    </div>`;
}

function renderCard(handCard, game, selectedUid) {
  const card = CARDS[handCard.cardId];
  const playable = canPlayCard(game, handCard.uid);
  const classes = ['card', card.weapon];
  if (!playable) classes.push('uncastable');
  if (card.unplayable) classes.push('unplayable');
  if (selectedUid === handCard.uid) classes.push('selected');

  return `
    <div class="${classes.join(' ')}" data-uid="${handCard.uid}">
      <div class="cost">${card.cost}</div>
      <div class="cname">${esc(card.name)}</div>
      <div class="ctext">${esc(card.text)}</div>
    </div>`;
}

function renderEnemy(enemy, idx, targetable) {
  const hpPct = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
  const blockPct = Math.min(100, (enemy.block / 20) * 100);
  const classes = ['enemy-card'];
  if (enemy.dead) classes.push('dead');
  if (targetable && !enemy.dead) classes.push('targetable');

  return `
    <div class="${classes.join(' ')}" data-target="${idx}">
      <div class="ename">${esc(enemy.name)}</div>
      <div class="bar hp"><div style="width:${hpPct}%"></div></div>
      <div class="stat-row"><span>HP</span><span>${enemy.hp}/${enemy.maxHp}</span></div>
      ${enemy.block > 0 ? `<div class="bar block"><div style="width:${blockPct}%"></div></div><div class="stat-row"><span>방어막</span><span>${enemy.block}</span></div>` : ''}
      <div class="intent ${enemy.intent ? enemy.intent.type : ''}">${enemy.dead ? '처치됨' : intentText(enemy.intent)}</div>
      <div class="chips">${enemy.penStacks ? `<span class="chip pen">관통상 ${enemy.penStacks}</span>` : ''}</div>
    </div>`;
}

function renderBattle(game, appState) {
  const p = game.player;
  const energyOrbs = Array.from({ length: p.maxEnergy }, (_, i) =>
    `<div class="energy-orb${i < p.energy ? '' : ' spent'}"></div>`).join('');

  const targeting = appState.selectedUid != null;
  const enemiesHtml = game.enemies.map((e, i) => renderEnemy(e, i, targeting)).join('');
  const handHtml = game.hand.map((hc) => renderCard(hc, game, appState.selectedUid)).join('');
  const logHtml = game.log.slice(-12).map((l) => `<div>${esc(l)}</div>`).join('');

  const hpPct = Math.max(0, (p.hp / p.maxHp) * 100);
  const blockPct = Math.min(100, (p.block / 20) * 100);

  return `
    <div class="battle">
      <div class="topbar">
        <span>턴 ${game.turnNumber}</span>
        <span>뽑기 ${game.deck.length} · 손패 ${game.hand.length} · 버림 ${game.discard.length} · 소멸 ${game.exhaust.length}</span>
      </div>

      <div class="enemy-stage">${enemiesHtml}</div>

      <div class="status-strip">
        <div class="stat">
          <span class="label">체력</span>
          <div class="hp-bar-wrap bar hp"><div style="width:${hpPct}%"></div></div>
          <span class="value">${p.hp} / ${p.maxHp}</span>
        </div>
        <div class="stat">
          <span class="label">방어막</span>
          <div class="block-bar-wrap bar block"><div style="width:${blockPct}%"></div></div>
          <span class="value">${p.block}</span>
        </div>
        <div class="stat">
          <span class="label">에너지</span>
          <div class="energy-row">${energyOrbs}</div>
        </div>
        <div class="stat">
          <span class="label">회피 스택 (캡 3)</span>
          <span class="value">${p.evasion}</span>
        </div>
        <div class="stat">
          <span class="label synergy">시너지: 이번턴 검</span>
          <span class="value synergy">${p.swordPlayedThisTurn}</span>
        </div>
      </div>

      <div class="log-panel">${logHtml}</div>

      <div class="targeting-hint">${targeting ? '대상 몬스터를 클릭하세요 (같은 카드를 다시 클릭하면 취소)' : ''}</div>

      <div class="hand-dock">${handHtml}</div>

      <div class="controls">
        <button class="btn primary" id="end-turn-btn">턴 종료</button>
        <button class="btn debug" id="debug-evasion-btn">디버그: 회피 +1</button>
      </div>
    </div>`;
}

function renderOverlay(phase) {
  const win = phase === 'won';
  return `
    <div class="overlay">
      <div class="overlay-box ${win ? 'win' : 'lose'}">
        <h2>${win ? '전투 승리!' : '패배...'}</h2>
        <button class="btn primary" id="restart-btn">다시 선택</button>
      </div>
    </div>`;
}

function bindPicker(root, actions) {
  root.querySelectorAll('[data-enemy]').forEach((btn) => {
    btn.addEventListener('click', () => actions.pick(btn.dataset.enemy));
  });
}

function bindBattle(root, game, appState, actions) {
  root.querySelectorAll('.card[data-uid]').forEach((el) => {
    el.addEventListener('click', () => actions.selectCard(Number(el.dataset.uid)));
  });
  root.querySelectorAll('.enemy-card.targetable[data-target]').forEach((el) => {
    el.addEventListener('click', () => actions.selectTarget(Number(el.dataset.target)));
  });
  const endBtn = root.querySelector('#end-turn-btn');
  if (endBtn) endBtn.addEventListener('click', actions.endTurn);
  const debugBtn = root.querySelector('#debug-evasion-btn');
  if (debugBtn) debugBtn.addEventListener('click', actions.debugEvasion);
}

export function render(root, appState, actions) {
  if (appState.screen === 'picker') {
    root.innerHTML = renderPicker();
    bindPicker(root, actions);
    return;
  }
  const game = appState.game;
  root.innerHTML = renderBattle(game, appState);
  bindBattle(root, game, appState, actions);
  if (game.phase === 'won' || game.phase === 'lost') {
    root.insertAdjacentHTML('beforeend', renderOverlay(game.phase));
    root.querySelector('#restart-btn').addEventListener('click', actions.restart);
  }
}
