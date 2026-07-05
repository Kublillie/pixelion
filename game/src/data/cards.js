// Phase A loadout: 검(고급 4장) + 창(고급 4장) + 중립(타격/수비 x2) — GDD §10, §9
// Deliberate deviation from the §1 "시작덱 7장"(견습 단계) spec: Phase A is an explicit
// combat-feel sandbox (§14), so the demo equips 고급 등급 gear to exercise every
// mechanic listed for Phase A (아머브레이크·관통·관통상·드로우) in one sitting.

export const CARDS = {
  sword_slash: {
    id: 'sword_slash', name: '베기', weapon: 'sword', cost: 1, type: 'attack',
    text: '딜 6', targets: 'enemy', dmg: 6,
  },
  sword_smash: {
    id: 'sword_smash', name: '강타', weapon: 'sword', cost: 1, type: 'attack',
    text: '딜 7 · 아머브레이크', targets: 'enemy', dmg: 7, armorBreak: true,
  },
  sword_insight_strike: {
    id: 'sword_insight_strike', name: '간파의일격', weapon: 'sword', cost: 1, type: 'attack',
    text: '딜 5 + 드로우 1', targets: 'enemy', dmg: 5, draw: 1,
  },
  sword_stance: {
    id: 'sword_stance', name: '방어자세', weapon: 'sword', cost: 1, type: 'skill',
    text: '블록 5', targets: 'self', block: 5,
  },

  spear_thrust: {
    id: 'spear_thrust', name: '창격', weapon: 'spear', cost: 1, type: 'attack',
    text: '딜 5 + 관통상 1', targets: 'enemy', dmg: 5, applyPenStacks: 1,
  },
  spear_counter: {
    id: 'spear_counter', name: '맞창', weapon: 'spear', cost: 1, type: 'attack',
    text: '딜 4 (적 공격 의도 시 최종딜 8)', targets: 'enemy', dmg: 4, counterDmg: 8,
  },
  spear_pierce: {
    id: 'spear_pierce', name: '꿰뚫기', weapon: 'spear', cost: 1, type: 'attack',
    text: '딜 5 · 관통(방어막 무시)', targets: 'enemy', dmg: 5, pierce: true,
  },
  spear_flurry: {
    id: 'spear_flurry', name: '연속찌르기', weapon: 'spear', cost: 1, type: 'attack',
    text: '딜 3×2 + 관통상 1', targets: 'enemy', dmg: 3, hits: 2, applyPenStacks: 1,
  },

  neutral_strike: {
    id: 'neutral_strike', name: '타격', weapon: 'neutral', cost: 1, type: 'attack',
    text: '딜 4', targets: 'enemy', dmg: 4,
  },
  neutral_defend: {
    id: 'neutral_defend', name: '수비', weapon: 'neutral', cost: 1, type: 'skill',
    text: '블록 4', targets: 'self', block: 4,
  },

  curse: {
    id: 'curse', name: '저주', weapon: 'curse', cost: 0, type: 'curse',
    text: '사용 불가 · 턴 종료 시 소멸', targets: 'none', unplayable: true,
  },
};

export const STARTER_DECK = [
  'sword_slash', 'sword_smash', 'sword_insight_strike', 'sword_stance',
  'spear_thrust', 'spear_counter', 'spear_pierce', 'spear_flurry',
  'neutral_strike', 'neutral_strike', 'neutral_defend', 'neutral_defend',
];
