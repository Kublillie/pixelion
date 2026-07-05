import { createGame, playCard, endPlayerTurn, debugGrantEvasion, canPlayCard } from './engine/combat.js';
import { CARDS } from './data/cards.js';
import { render } from './ui/render.js';
import { validateCards } from './engine/validate.js';

validateCards();

const appState = { screen: 'picker', game: null, selectedUid: null };
const root = document.getElementById('app');

function rerender() {
  render(root, appState, actions);
}

const actions = {
  pick(enemyKey) {
    appState.game = createGame(enemyKey);
    appState.screen = 'battle';
    appState.selectedUid = null;
    rerender();
  },
  selectCard(uid) {
    const game = appState.game;
    if (!game || game.phase !== 'player') return;
    const handCard = game.hand.find((c) => c.uid === uid);
    if (!handCard) return;
    const card = CARDS[handCard.cardId];
    if (card.unplayable || !canPlayCard(game, uid)) return;

    if (card.targets === 'enemy') {
      appState.selectedUid = appState.selectedUid === uid ? null : uid;
      rerender();
    } else {
      playCard(game, uid, null);
      appState.selectedUid = null;
      rerender();
    }
  },
  selectTarget(idx) {
    const game = appState.game;
    if (!game || appState.selectedUid == null) return;
    playCard(game, appState.selectedUid, idx);
    appState.selectedUid = null;
    rerender();
  },
  endTurn() {
    const game = appState.game;
    if (!game || game.phase !== 'player') return;
    endPlayerTurn(game);
    rerender();
  },
  debugEvasion() {
    const game = appState.game;
    if (!game) return;
    debugGrantEvasion(game, 1);
    rerender();
  },
  restart() {
    appState.screen = 'picker';
    appState.game = null;
    appState.selectedUid = null;
    rerender();
  },
};

rerender();
