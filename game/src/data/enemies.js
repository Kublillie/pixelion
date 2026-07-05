// R1 몬스터 4종 + 오크 족장(보스) — GDD §7. Phase A demo pool (§14).
// decide() is called once per upcoming enemy turn and returns the intent object
// shown to the player during their turn (§6-1). Effects for each intent.type are
// applied generically by the combat engine (attack/block/curse/heal/transition).

export const ENEMIES = {
  goblin_warrior: {
    key: 'goblin_warrior', name: '고블린 전사', trait: '광폭', maxHp: 18,
    decide(enemy) {
      return { type: 'attack', value: 6, hits: 1 };
    },
  },

  skeleton_soldier: {
    key: 'skeleton_soldier', name: '해골 병사', trait: '방패', maxHp: 18,
    decide(enemy) {
      const turnNumber = (enemy.turnCounter || 0) + 1;
      enemy.turnCounter = turnNumber;
      return turnNumber % 2 === 0
        ? { type: 'block', value: 8 }
        : { type: 'attack', value: 5, hits: 1 };
    },
  },

  rogue: {
    key: 'rogue', name: '도적', trait: '주술', maxHp: 16,
    decide(enemy) {
      const turnNumber = (enemy.turnCounter || 0) + 1;
      enemy.turnCounter = turnNumber;
      return turnNumber % 3 === 0
        ? { type: 'curse', label: '저주 삽입' }
        : { type: 'attack', value: 4, hits: 1 };
    },
  },

  slime: {
    key: 'slime', name: '슬라임', trait: '치유', maxHp: 25,
    decide(enemy) {
      const turnNumber = (enemy.turnCounter || 0) + 1;
      enemy.turnCounter = turnNumber;
      return turnNumber % 3 === 0
        ? { type: 'heal', value: 5 }
        : { type: 'attack', value: 4, hits: 1 };
    },
  },

  orc_chief: {
    key: 'orc_chief', name: '오크 족장', trait: '보스', maxHp: 70, boss: true,
    decide(enemy, rng) {
      if (enemy.phase !== 2 && enemy.hp <= Math.ceil(enemy.maxHp * 0.5)) {
        enemy.phase = 2;
        return { type: 'transition', label: '전환 준비' };
      }
      if (enemy.phase === 2) {
        return rng() < 0.5
          ? { type: 'attack', value: 7, hits: 2 }
          : { type: 'attack', value: 10, hits: 1 };
      }
      const turnNumber = (enemy.turnCounter || 0) + 1;
      enemy.turnCounter = turnNumber;
      return turnNumber % 2 === 1
        ? { type: 'attack', value: 10, hits: 1 }
        : { type: 'block', value: 12 };
    },
  },
};

export const ENEMY_ORDER = ['goblin_warrior', 'skeleton_soldier', 'rogue', 'slime', 'orc_chief'];
