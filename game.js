'use strict';

// ── Constants ─────────────────────────────────────────────────────────────────
const COLS        = 10;
const ROWS        = 20;
const CELL        = 30;          // px per cell on main board
const NEXT_CELL   = 24;          // px per cell in next-piece preview
const COLORS = {
  I: '#00cfcf',
  O: '#f0d000',
  T: '#a000f0',
  S: '#00b800',
  Z: '#f00000',
  J: '#0000f0',
  L: '#f0a000',
};

// Tetromino shapes – each piece is an array of rotations,
// each rotation is a flat array of [col, row] offsets from the pivot.
const PIECES = {
  I: [
    [[0,1],[1,1],[2,1],[3,1]],
    [[2,0],[2,1],[2,2],[2,3]],
    [[0,2],[1,2],[2,2],[3,2]],
    [[1,0],[1,1],[1,2],[1,3]],
  ],
  O: [
    [[1,0],[2,0],[1,1],[2,1]],
    [[1,0],[2,0],[1,1],[2,1]],
    [[1,0],[2,0],[1,1],[2,1]],
    [[1,0],[2,0],[1,1],[2,1]],
  ],
  T: [
    [[1,0],[0,1],[1,1],[2,1]],
    [[1,0],[1,1],[2,1],[1,2]],
    [[0,1],[1,1],[2,1],[1,2]],
    [[1,0],[0,1],[1,1],[1,2]],
  ],
  S: [
    [[1,0],[2,0],[0,1],[1,1]],
    [[1,0],[1,1],[2,1],[2,2]],
    [[1,1],[2,1],[0,2],[1,2]],
    [[0,0],[0,1],[1,1],[1,2]],
  ],
  Z: [
    [[0,0],[1,0],[1,1],[2,1]],
    [[2,0],[1,1],[2,1],[1,2]],
    [[0,1],[1,1],[1,2],[2,2]],
    [[1,0],[0,1],[1,1],[0,2]],
  ],
  J: [
    [[0,0],[0,1],[1,1],[2,1]],
    [[1,0],[2,0],[1,1],[1,2]],
    [[0,1],[1,1],[2,1],[2,2]],
    [[1,0],[1,1],[0,2],[1,2]],
  ],
  L: [
    [[2,0],[0,1],[1,1],[2,1]],
    [[1,0],[1,1],[1,2],[2,2]],
    [[0,1],[1,1],[2,1],[0,2]],
    [[0,0],[1,0],[1,1],[1,2]],
  ],
};

const PIECE_KEYS = Object.keys(PIECES);

// Points awarded for clearing 1-4 lines simultaneously
const LINE_POINTS = [0, 100, 300, 500, 800];

// Drop interval (ms) per level (index = level-1, capped at index 9)
const SPEEDS = [800, 650, 500, 400, 300, 220, 160, 110, 70, 40];

// ── Canvas / DOM ──────────────────────────────────────────────────────────────
const boardCanvas  = document.getElementById('board');
const boardCtx     = boardCanvas.getContext('2d');
const nextCanvas   = document.getElementById('next');
const nextCtx      = nextCanvas.getContext('2d');

const scoreEl      = document.getElementById('score');
const bestEl       = document.getElementById('best');
const levelEl      = document.getElementById('level');
const linesEl      = document.getElementById('lines');

const overlayStart    = document.getElementById('overlay-start');
const overlayPause    = document.getElementById('overlay-pause');
const overlayGameover = document.getElementById('overlay-gameover');
const gameoverScore   = document.getElementById('gameover-score');

const btnStart   = document.getElementById('btn-start');
const btnResume  = document.getElementById('btn-resume');
const btnRestart = document.getElementById('btn-restart');

const mcRotate = document.getElementById('mc-rotate');
const mcLeft   = document.getElementById('mc-left');
const mcDown   = document.getElementById('mc-down');
const mcRight  = document.getElementById('mc-right');
const mcDrop   = document.getElementById('mc-drop');

// ── Game state ────────────────────────────────────────────────────────────────
let grid;           // ROWS x COLS array of color strings or null
let current;        // { type, rotation, x, y }
let next;           // { type, rotation }
let score;
let best;
let level;
let lines;
let running;        // true while game loop is active
let paused;
let dropTimer;      // setInterval handle
let lockTimer;      // setTimeout handle for lock delay

function loadBest() {
  return parseInt(localStorage.getItem('tetris_best') || '0', 10);
}
function saveBest(v) {
  localStorage.setItem('tetris_best', String(v));
}

// ── Grid helpers ──────────────────────────────────────────────────────────────
function makeGrid() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function cellsOf(piece) {
  // Returns absolute [col, row] positions for the piece on the board
  return PIECES[piece.type][piece.rotation].map(([dc, dr]) => [
    piece.x + dc,
    piece.y + dr,
  ]);
}

function isValid(piece, grid) {
  return cellsOf(piece).every(([c, r]) =>
    c >= 0 && c < COLS && r >= 0 && r < ROWS && !grid[r][c]
  );
}

function placePiece(piece, grid) {
  const color = COLORS[piece.type];
  cellsOf(piece).forEach(([c, r]) => {
    if (r >= 0) grid[r][c] = color;
  });
}

function clearLines(grid) {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (grid[r].every(cell => cell !== null)) {
      grid.splice(r, 1);
      grid.unshift(Array(COLS).fill(null));
      cleared++;
      r++; // re-check same row index
    }
  }
  return cleared;
}

// ── Piece factory ─────────────────────────────────────────────────────────────
function randomPiece() {
  const type = PIECE_KEYS[Math.floor(Math.random() * PIECE_KEYS.length)];
  return { type, rotation: 0, x: 3, y: -1 };
}

function spawnPiece() {
  current = { ...next, x: 3, y: -1 };
  next    = randomPiece();
  // If the spawned piece immediately collides → game over
  if (!isValid(current, grid)) {
    endGame();
  }
}

// ── Rotation (with wall-kick) ─────────────────────────────────────────────────
function rotatePiece() {
  if (!running || paused) return;
  const rotated = {
    ...current,
    rotation: (current.rotation + 1) % 4,
  };
  // Try plain rotation, then wall-kick offsets
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    const kicked = { ...rotated, x: rotated.x + kick };
    if (isValid(kicked, grid)) {
      current = kicked;
      drawAll();
      return;
    }
  }
}

// ── Movement ──────────────────────────────────────────────────────────────────
function moveLeft() {
  if (!running || paused) return;
  const moved = { ...current, x: current.x - 1 };
  if (isValid(moved, grid)) { current = moved; drawAll(); }
}

function moveRight() {
  if (!running || paused) return;
  const moved = { ...current, x: current.x + 1 };
  if (isValid(moved, grid)) { current = moved; drawAll(); }
}

function softDrop() {
  if (!running || paused) return;
  const moved = { ...current, y: current.y + 1 };
  if (isValid(moved, grid)) {
    current = moved;
    score += 1;
    updateHUD();
    drawAll();
    resetDropTimer();
  } else {
    lockPiece();
  }
}

function hardDrop() {
  if (!running || paused) return;
  let dropped = 0;
  while (true) {
    const moved = { ...current, y: current.y + 1 };
    if (isValid(moved, grid)) {
      current = moved;
      dropped++;
    } else {
      break;
    }
  }
  score += dropped * 2;
  updateHUD();
  lockPiece();
}

// ── Locking ───────────────────────────────────────────────────────────────────
function lockPiece() {
  clearTimeout(lockTimer);
  placePiece(current, grid);
  const cleared = clearLines(grid);
  if (cleared > 0) {
    score += LINE_POINTS[cleared] * level;
    lines += cleared;
    level = Math.floor(lines / 10) + 1;
    updateHUD();
    resetDropTimer();
  }
  if (score > best) {
    best = score;
    saveBest(best);
    bestEl.textContent = best;
  }
  spawnPiece();
  drawAll();
}

// ── Auto-drop timer ───────────────────────────────────────────────────────────
function getSpeed() {
  return SPEEDS[Math.min(level - 1, SPEEDS.length - 1)];
}

function resetDropTimer() {
  clearInterval(dropTimer);
  dropTimer = setInterval(tick, getSpeed());
}

function tick() {
  if (!running || paused) return;
  const moved = { ...current, y: current.y + 1 };
  if (isValid(moved, grid)) {
    current = moved;
    drawAll();
  } else {
    lockPiece();
  }
}

// ── Drawing ───────────────────────────────────────────────────────────────────
function drawCell(ctx, c, r, color, cellSize) {
  const x = c * cellSize;
  const y = r * cellSize;
  // Fill
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
  // Highlight (top-left bevel)
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x + 1, y + 1, cellSize - 2, 4);
  ctx.fillRect(x + 1, y + 1, 4, cellSize - 2);
  // Shadow (bottom-right bevel)
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.fillRect(x + 1, y + cellSize - 5, cellSize - 2, 4);
  ctx.fillRect(x + cellSize - 5, y + 1, 4, cellSize - 2);
}

function drawGhost() {
  let ghost = { ...current };
  while (isValid({ ...ghost, y: ghost.y + 1 }, grid)) {
    ghost = { ...ghost, y: ghost.y + 1 };
  }
  boardCtx.globalAlpha = 0.18;
  cellsOf(ghost).forEach(([c, r]) => {
    if (r >= 0) drawCell(boardCtx, c, r, COLORS[ghost.type], CELL);
  });
  boardCtx.globalAlpha = 1;
}

function drawBoard() {
  boardCtx.clearRect(0, 0, boardCanvas.width, boardCanvas.height);

  // Grid lines
  boardCtx.strokeStyle = 'rgba(255,255,255,0.04)';
  boardCtx.lineWidth   = 1;
  for (let c = 0; c <= COLS; c++) {
    boardCtx.beginPath();
    boardCtx.moveTo(c * CELL, 0);
    boardCtx.lineTo(c * CELL, ROWS * CELL);
    boardCtx.stroke();
  }
  for (let r = 0; r <= ROWS; r++) {
    boardCtx.beginPath();
    boardCtx.moveTo(0, r * CELL);
    boardCtx.lineTo(COLS * CELL, r * CELL);
    boardCtx.stroke();
  }

  // Placed cells
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c]) drawCell(boardCtx, c, r, grid[r][c], CELL);
    }
  }

  // Ghost piece
  if (running && !paused) drawGhost();

  // Active piece
  if (running) {
    cellsOf(current).forEach(([c, r]) => {
      if (r >= 0) drawCell(boardCtx, c, r, COLORS[current.type], CELL);
    });
  }
}

function drawNext() {
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  if (!next) return;
  const cells = PIECES[next.type][0];
  // Centre the piece in the 5x5 preview area
  const minC = Math.min(...cells.map(([c]) => c));
  const maxC = Math.max(...cells.map(([c]) => c));
  const minR = Math.min(...cells.map(([, r]) => r));
  const maxR = Math.max(...cells.map(([, r]) => r));
  const offC = Math.floor((5 - (maxC - minC + 1)) / 2) - minC;
  const offR = Math.floor((5 - (maxR - minR + 1)) / 2) - minR;
  cells.forEach(([c, r]) => {
    drawCell(nextCtx, c + offC, r + offR, COLORS[next.type], NEXT_CELL);
  });
}

function drawAll() {
  drawBoard();
  drawNext();
}

// ── HUD ───────────────────────────────────────────────────────────────────────
function updateHUD() {
  scoreEl.textContent = score;
  bestEl.textContent  = best;
  levelEl.textContent = level;
  linesEl.textContent = lines;
}

// ── Game lifecycle ────────────────────────────────────────────────────────────
function startGame() {
  grid    = makeGrid();
  score   = 0;
  best    = loadBest();
  level   = 1;
  lines   = 0;
  running = true;
  paused  = false;

  next    = randomPiece();
  spawnPiece();

  updateHUD();
  showOverlay(null);
  resetDropTimer();
  drawAll();
}

function endGame() {
  running = false;
  clearInterval(dropTimer);
  clearTimeout(lockTimer);
  if (score > best) {
    best = score;
    saveBest(best);
  }
  gameoverScore.textContent = 'Score: ' + score;
  showOverlay('gameover');
  drawAll();
}

function togglePause() {
  if (!running) return;
  paused = !paused;
  if (paused) {
    clearInterval(dropTimer);
    showOverlay('pause');
  } else {
    resetDropTimer();
    showOverlay(null);
    drawAll();
  }
}

// ── Overlay helper ────────────────────────────────────────────────────────────
function showOverlay(which) {
  overlayStart.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayGameover.classList.add('hidden');
  if (which === 'start')    overlayStart.classList.remove('hidden');
  if (which === 'pause')    overlayPause.classList.remove('hidden');
  if (which === 'gameover') overlayGameover.classList.remove('hidden');
}

// ── Keyboard input ────────────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  switch (e.code) {
    case 'ArrowLeft':  e.preventDefault(); moveLeft();    break;
    case 'ArrowRight': e.preventDefault(); moveRight();   break;
    case 'ArrowUp':    e.preventDefault(); rotatePiece(); break;
    case 'ArrowDown':  e.preventDefault(); softDrop();    break;
    case 'Space':      e.preventDefault(); hardDrop();    break;
    case 'KeyP':       togglePause();                     break;
    case 'Enter':
      if (!running) startGame();
      break;
  }
});

// ── Button listeners ──────────────────────────────────────────────────────────
btnStart.addEventListener('click',   startGame);
btnResume.addEventListener('click',  () => { if (paused) togglePause(); });
btnRestart.addEventListener('click', startGame);

// ── Mobile controls ───────────────────────────────────────────────────────────
function addMobileBtn(el, fn) {
  el.addEventListener('touchstart', e => { e.preventDefault(); fn(); }, { passive: false });
  el.addEventListener('click', fn);
}
addMobileBtn(mcRotate, rotatePiece);
addMobileBtn(mcLeft,   moveLeft);
addMobileBtn(mcDown,   softDrop);
addMobileBtn(mcRight,  moveRight);
addMobileBtn(mcDrop,   hardDrop);

// ── Init ──────────────────────────────────────────────────────────────────────
best = loadBest();
bestEl.textContent = best;
showOverlay('start');
drawBoard();   // draw empty board behind start overlay
