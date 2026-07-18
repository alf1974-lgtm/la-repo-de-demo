/**
 * Tic Tac Toe — two players, same browser
 * Player 1 = X  |  Player 2 = O
 *
 * After each move the UI reminds the current player to hand
 * the mouse/device to the other player.
 */

// ── Winning combinations ──────────────────────────────────────────────────────
const WIN_COMBOS = [
  [0, 1, 2], // top row
  [3, 4, 5], // middle row
  [6, 7, 8], // bottom row
  [0, 3, 6], // left col
  [1, 4, 7], // middle col
  [2, 5, 8], // right col
  [0, 4, 8], // diagonal ↘
  [2, 4, 6], // diagonal ↙
];

// ── DOM references ────────────────────────────────────────────────────────────
const cells         = document.querySelectorAll('.cell');
const board         = document.getElementById('board');
const statusText    = document.getElementById('status-text');
const statusDot     = document.getElementById('status-indicator');
const passNudge     = document.getElementById('pass-nudge');
const winsXEl       = document.getElementById('wins-x');
const winsOEl       = document.getElementById('wins-o');
const drawsEl       = document.getElementById('draws');
const scoreCardX    = document.getElementById('score-x');
const scoreCardO    = document.getElementById('score-o');
const restartBtn    = document.getElementById('restart-btn');
const resetScoreBtn = document.getElementById('reset-scores-btn');

// ── Game state ────────────────────────────────────────────────────────────────
let boardState;    // array[9]: null | 'X' | 'O'
let currentPlayer; // 'X' or 'O'
let gameOver;
let scores = { X: 0, O: 0, draw: 0 };

// ── Initialise / restart a round ─────────────────────────────────────────────
function initGame() {
  boardState    = Array(9).fill(null);
  currentPlayer = 'X';
  gameOver      = false;

  cells.forEach(cell => {
    cell.textContent = '';
    cell.className   = 'cell'; // wipe all state classes
  });

  board.classList.remove('locked');
  passNudge.textContent = '';
  updateStatus();
  updateScoreHighlight();
}

// ── Handle a cell click ───────────────────────────────────────────────────────
function handleCellClick(e) {
  const cell  = e.currentTarget;
  const index = parseInt(cell.dataset.index, 10);

  // Ignore if game is over or cell already taken
  if (gameOver || boardState[index] !== null) return;

  // Place the mark
  boardState[index] = currentPlayer;
  cell.textContent  = currentPlayer;
  cell.classList.add('taken', currentPlayer.toLowerCase(), 'pop');

  // Remove pop class after animation so it can re-trigger if needed
  cell.addEventListener('animationend', () => cell.classList.remove('pop'), { once: true });

  // Check result
  const winCombo = getWinCombo();

  if (winCombo) {
    endGame('win', winCombo);
  } else if (boardState.every(v => v !== null)) {
    endGame('draw');
  } else {
    // Switch player and prompt the hand-off
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    updateStatus();
    updateScoreHighlight();
    showPassNudge();
  }
}

// ── Show the "pass the mouse" reminder ───────────────────────────────────────
function showPassNudge() {
  const nextLabel = currentPlayer === 'X' ? 'Player 1' : 'Player 2';
  passNudge.textContent = `🖱️  Hand the mouse to ${nextLabel}!`;
}

// ── Check for a winning combination ──────────────────────────────────────────
function getWinCombo() {
  return WIN_COMBOS.find(([a, b, c]) =>
    boardState[a] !== null &&
    boardState[a] === boardState[b] &&
    boardState[b] === boardState[c]
  ) || null;
}

// ── End the game ──────────────────────────────────────────────────────────────
function endGame(result, winCombo = []) {
  gameOver = true;
  board.classList.add('locked');
  passNudge.textContent = ''; // no hand-off needed — game is done

  if (result === 'win') {
    const winner      = currentPlayer;
    const playerLabel = winner === 'X' ? 'Player 1 (X)' : 'Player 2 (O)';

    scores[winner]++;
    updateScoreDisplay();

    // Highlight winning cells
    winCombo.forEach(i => cells[i].classList.add('winner'));

    statusText.textContent = `🎉 ${playerLabel} wins!`;
    statusDot.className    = 'status-indicator game-over';
  } else {
    scores.draw++;
    updateScoreDisplay();

    statusText.textContent = "It's a draw!";
    statusDot.className    = 'status-indicator game-over';
  }

  // Remove active-turn highlight from both score cards
  scoreCardX.classList.remove('active-turn');
  scoreCardO.classList.remove('active-turn');
}

// ── Update the status bar text & dot ─────────────────────────────────────────
function updateStatus() {
  if (currentPlayer === 'X') {
    statusText.textContent = "Player 1's turn  (X)";
    statusDot.className    = 'status-indicator';         // red dot
  } else {
    statusText.textContent = "Player 2's turn  (O)";
    statusDot.className    = 'status-indicator o-turn';  // blue dot
  }
}

// ── Highlight the active player's score card ──────────────────────────────────
function updateScoreHighlight() {
  if (currentPlayer === 'X') {
    scoreCardX.classList.add('active-turn');
    scoreCardO.classList.remove('active-turn');
  } else {
    scoreCardO.classList.add('active-turn');
    scoreCardX.classList.remove('active-turn');
  }
}

// ── Refresh score numbers in the DOM ─────────────────────────────────────────
function updateScoreDisplay() {
  winsXEl.textContent = scores.X;
  winsOEl.textContent = scores.O;
  drawsEl.textContent = scores.draw;
}

// ── Button handlers ───────────────────────────────────────────────────────────
restartBtn.addEventListener('click', initGame);

resetScoreBtn.addEventListener('click', () => {
  scores = { X: 0, O: 0, draw: 0 };
  updateScoreDisplay();
  initGame();
});

// ── Attach cell listeners & kick off the first game ───────────────────────────
cells.forEach(cell => cell.addEventListener('click', handleCellClick));
initGame();
