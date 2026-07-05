// §0 밸런스 헌법 자동 검증 (dev-only, console 경고만 — 빌드를 막지 않음)
import { CARDS } from '../data/cards.js';

// §0-2 코스트-효과 환산표
const PURE_DMG = { 0: 3, 1: 6, 2: 12.5, 3: 19 };
const PURE_BLOCK = { 0: 3.5, 1: 5, 2: 11, 3: 16 };
const UTIL_DMG = { 0: 2.5, 1: 4.5, 2: 9.5, 3: 15 };
const TOLERANCE = 1.5; // 1차 기준값 표라 약간의 편차 허용

function hasUtility(card) {
  return !!(card.draw || card.applyPenStacks || card.pierce || card.armorBreak);
}

export function validateCards() {
  const warnings = [];
  for (const card of Object.values(CARDS)) {
    if (card.unplayable) continue; // 저주 등은 헌법 대상 외

    if (card.type === 'attack') {
      const totalDmg = (card.dmg || 0) * (card.hits || 1);
      const table = hasUtility(card) ? UTIL_DMG : PURE_DMG;
      const anchor = table[card.cost];
      if (anchor !== undefined && Math.abs(totalDmg - anchor) > TOLERANCE) {
        warnings.push(`[validate] ${card.name}: 코스트${card.cost} 총딜 ${totalDmg} — 기준 ${anchor} 대비 편차 큼`);
      }
    }
    if (card.type === 'skill' && card.block) {
      const anchor = PURE_BLOCK[card.cost];
      if (anchor !== undefined && Math.abs(card.block - anchor) > TOLERANCE) {
        warnings.push(`[validate] ${card.name}: 코스트${card.cost} 블록 ${card.block} — 기준 ${anchor} 대비 편차 큼`);
      }
    }
  }

  if (warnings.length) {
    console.warn(`validate.js: 카드 ${warnings.length}건 헌법(§0) 편차 감지`);
    warnings.forEach((w) => console.warn(w));
  } else {
    console.info('validate.js: 전 카드 §0 헌법 통과');
  }
  return warnings;
}
