const ROWS = 6;
const COLS = 7;
const EMPTY = 0;
const PLAYER_1 = 1; // Red
const PLAYER_2 = 2; // Yellow (AI or Human 2)

// Detect game mode from URL
const urlParams = new URLSearchParams(window.location.search);
const gameMode = urlParams.get('mode') || 'single'; // default to single player

let board = [];
let currentPlayer = PLAYER_1;
let gameActive = true;
let isAnimating = false;

// DOM Elements
const boardElement = document.getElementById('board');
const turnIndicator = document.getElementById('turn-indicator');
const gameStatus = document.getElementById('game-status');
const difficultySelect = document.getElementById('difficulty');
const resetBtn = document.getElementById('reset-btn');
const winOverlay = document.getElementById('win-overlay');
const winMessage = document.getElementById('win-message');
const playAgainBtn = document.getElementById('play-again-btn');

// Initialize Game
function initGame() {
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY));
    currentPlayer = PLAYER_1;
    gameActive = true;
    isAnimating = false;
    
    // Hide difficulty in two player mode
    if (gameMode === 'multi') {
        difficultySelect.parentElement.style.display = 'none';
        document.querySelector('header p').textContent = "Two Player Match";
    }
    
    updateTurnUI();
    gameStatus.textContent = "Match in Progress...";
    winOverlay.classList.add('hidden');
    
    renderBoard();
}

// Render Board UI
function renderBoard() {
    boardElement.innerHTML = '';
    
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell', 'clickable');
            cell.dataset.row = r;
            cell.dataset.col = c;
            
            // Interaction listeners
            cell.addEventListener('click', () => handleColumnClick(c));
            
            boardElement.appendChild(cell);
        }
    }
}

// Update Turn UI
function updateTurnUI() {
    if (currentPlayer === PLAYER_1) {
        turnIndicator.innerHTML = gameMode === 'multi' ? "Player 1's Turn (Red)" : "Your Turn (Red)";
        turnIndicator.className = "turn-indicator player-turn";
    } else {
        turnIndicator.innerHTML = gameMode === 'multi' ? "Player 2's Turn (Yellow)" : "AI Turn (Yellow)";
        turnIndicator.className = "turn-indicator ai-turn";
    }
}

// Find lowest empty row in column
function getAvailableRow(col) {
    for (let r = ROWS - 1; r >= 0; r--) {
        if (board[r][col] === EMPTY) {
            return r;
        }
    }
    return -1; // Column full
}

// User clicks a column
function handleColumnClick(col) {
    if (!gameActive || isAnimating) return;
    
    // In Single Player, ignore clicks if it's the AI's turn
    if (gameMode === 'single' && currentPlayer !== PLAYER_1) return;
    
    const row = getAvailableRow(col);
    if (row !== -1) {
        dropToken(row, col, currentPlayer);
    }
}

// Drop token with animation
function dropToken(row, col, player) {
    isAnimating = true;
    board[row][col] = player;
    
    const cellIndex = row * COLS + col;
    const cell = boardElement.children[cellIndex];
    cell.classList.remove('clickable'); // No longer clickable
    
    const token = document.createElement('div');
    token.classList.add('token');
    token.classList.add(player === PLAYER_1 ? 'red' : 'yellow');
    
    cell.appendChild(token);
    
    // Trigger animation via reflow
    void token.offsetWidth;
    token.classList.add('drop');
    
    // Wait for animation to finish
    setTimeout(() => {
        isAnimating = false;
        checkGameState(row, col, player);
    }, 500); // 500ms matches CSS transition
}

// Check Win/Draw
function checkGameState(r, c, player) {
    if (checkWin(r, c, player)) {
        gameActive = false;
        showWin(player);
        return;
    }
    
    if (checkDraw()) {
        gameActive = false;
        showDraw();
        return;
    }
    
    // Switch turn
    currentPlayer = currentPlayer === PLAYER_1 ? PLAYER_2 : PLAYER_1;
    updateTurnUI();
    
    // Trigger AI if it's Single Player and Player 2's turn
    if (gameMode === 'single' && currentPlayer === PLAYER_2) {
        setTimeout(makeAIMove, 500); // Small pause for realism
    }
}

// Win Detection Logic
function checkWin(r, c, player) {
    // Check horizontal, vertical, diagonal right, diagonal left
    return checkDirection(r, c, player, 0, 1) || // Horizontal
           checkDirection(r, c, player, 1, 0) || // Vertical
           checkDirection(r, c, player, 1, 1) || // Diagonal \
           checkDirection(r, c, player, 1, -1);  // Diagonal /
}

function checkDirection(r, c, player, dRow, dCol) {
    let count = 1; // Count the dropped token itself
    let winningCells = [{r, c}];
    
    // Check one way
    let i = r + dRow;
    let j = c + dCol;
    while (i >= 0 && i < ROWS && j >= 0 && j < COLS && board[i][j] === player) {
        count++;
        winningCells.push({r: i, c: j});
        i += dRow;
        j += dCol;
    }
    
    // Check opposite way
    i = r - dRow;
    j = c - dCol;
    while (i >= 0 && i < ROWS && j >= 0 && j < COLS && board[i][j] === player) {
        count++;
        winningCells.push({r: i, c: j});
        i -= dRow;
        j -= dCol;
    }
    
    if (count >= 4) {
        highlightWinningCells(winningCells);
        return true;
    }
    return false;
}

function checkDraw() {
    for (let c = 0; c < COLS; c++) {
        if (board[0][c] === EMPTY) {
            return false;
        }
    }
    return true;
}

// Visual Effects
function highlightWinningCells(cells) {
    cells.forEach(({r, c}) => {
        const cellIndex = r * COLS + c;
        const cell = boardElement.children[cellIndex];
        cell.classList.add('win');
    });
}

function showWin(player) {
    gameStatus.textContent = "Match Ended";
    
    let winnerName = "";
    if (gameMode === 'multi') {
        winnerName = player === PLAYER_1 ? "Player 1" : "Player 2";
    } else {
        winnerName = player === PLAYER_1 ? "You" : "AI";
    }
    
    winMessage.textContent = `${winnerName} Win${winnerName === "You" ? "" : "s"}!`;
    winMessage.style.color = player === PLAYER_1 ? "var(--player-red)" : "var(--ai-yellow)";
    
    winOverlay.classList.remove('hidden');
}

function showDraw() {
    gameStatus.textContent = "Match Ended";
    winMessage.textContent = "It's a Draw!";
    winMessage.style.color = "white";
    winOverlay.classList.remove('hidden');
}

// --- AI LOGIC ---
function makeAIMove() {
    if (!gameActive) return;
    
    gameStatus.textContent = "AI is thinking...";
    
    // Give UI time to update
    setTimeout(() => {
        const difficulty = difficultySelect.value;
        let col = -1;
        
        if (difficulty === "easy") {
            col = AIEasy();
        } else if (difficulty === "medium") {
            // Depth 3 Minimax
            let result = minimax(board, 3, -Infinity, Infinity, true);
            col = result.column;
        } else if (difficulty === "hard") {
            // Depth 6 Minimax with Alpha-Beta pruning
            let result = minimax(board, 7, -Infinity, Infinity, true);
            col = result.column;
        }
        
        // Fallback if minimax fails (shouldn't happen, but just in case)
        if (col === -1 || col === null) {
            col = AIEasy();
        }
        
        if (col !== -1) {
            const row = getAvailableRow(col);
            dropToken(row, col, PLAYER_2);
        }
    }, 50);
}

function AIEasy() {
    const validLocs = getValidLocations(board);
    if (validLocs.length > 0) {
        const randomIdx = Math.floor(Math.random() * validLocs.length);
        return validLocs[randomIdx];
    }
    return -1;
}

// --- MINIMAX & HEURISTICS ---

function getValidLocations(boardState) {
    const validLocations = [];
    for (let c = 0; c < COLS; c++) {
        if (boardState[0][c] === EMPTY) {
            validLocations.push(c);
        }
    }
    return validLocations;
}

function getAvailableRowState(boardState, col) {
    for (let r = ROWS - 1; r >= 0; r--) {
        if (boardState[r][col] === EMPTY) {
            return r;
        }
    }
    return -1;
}

function copyBoard(boardState) {
    return boardState.map(row => [...row]);
}

// Check win state without DOM manipulation for Minimax
function checkWinState(boardState, player) {
    // Horizontal
    for (let c = 0; c < COLS - 3; c++) {
        for (let r = 0; r < ROWS; r++) {
            if (boardState[r][c] === player && boardState[r][c+1] === player && boardState[r][c+2] === player && boardState[r][c+3] === player) {
                return true;
            }
        }
    }
    // Vertical
    for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS - 3; r++) {
            if (boardState[r][c] === player && boardState[r+1][c] === player && boardState[r+2][c] === player && boardState[r+3][c] === player) {
                return true;
            }
        }
    }
    // Positive Diagonal
    for (let c = 0; c < COLS - 3; c++) {
        for (let r = 0; r < ROWS - 3; r++) {
            if (boardState[r][c] === player && boardState[r+1][c+1] === player && boardState[r+2][c+2] === player && boardState[r+3][c+3] === player) {
                return true;
            }
        }
    }
    // Negative Diagonal
    for (let c = 0; c < COLS - 3; c++) {
        for (let r = 3; r < ROWS; r++) {
            if (boardState[r][c] === player && boardState[r-1][c+1] === player && boardState[r-2][c+2] === player && boardState[r-3][c+3] === player) {
                return true;
            }
        }
    }
    return false;
}

function isTerminalNode(boardState) {
    return checkWinState(boardState, PLAYER_1) || checkWinState(boardState, PLAYER_2) || getValidLocations(boardState).length === 0;
}

function evaluateWindow(window, player) {
    let score = 0;
    const oppPlayer = player === PLAYER_1 ? PLAYER_2 : PLAYER_1;
    
    let playerTokens = 0;
    let oppTokens = 0;
    let emptyCells = 0;

    for (const cell of window) {
        if (cell === player) playerTokens++;
        else if (cell === oppPlayer) oppTokens++;
        else emptyCells++;
    }

    if (playerTokens === 4) {
        score += 100;
    } else if (playerTokens === 3 && emptyCells === 1) {
        score += 5;
    } else if (playerTokens === 2 && emptyCells === 2) {
        score += 2;
    }

    if (oppTokens === 3 && emptyCells === 1) {
        score -= 4; // Penalize for blocking opponent
    }

    return score;
}

function scorePosition(boardState, player) {
    let score = 0;

    // Score center column (prefer center)
    let centerArray = [];
    for (let r = 0; r < ROWS; r++) {
        centerArray.push(boardState[r][Math.floor(COLS/2)]);
    }
    let centerCount = centerArray.filter(c => c === player).length;
    score += centerCount * 3;

    // Horizontal
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS - 3; c++) {
            const rowArray = boardState[r];
            const window = [rowArray[c], rowArray[c+1], rowArray[c+2], rowArray[c+3]];
            score += evaluateWindow(window, player);
        }
    }

    // Vertical
    for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS - 3; r++) {
            const window = [boardState[r][c], boardState[r+1][c], boardState[r+2][c], boardState[r+3][c]];
            score += evaluateWindow(window, player);
        }
    }

    // Positive Diagonal
    for (let r = 0; r < ROWS - 3; r++) {
        for (let c = 0; c < COLS - 3; c++) {
            const window = [boardState[r][c], boardState[r+1][c+1], boardState[r+2][c+2], boardState[r+3][c+3]];
            score += evaluateWindow(window, player);
        }
    }

    // Negative Diagonal
    for (let r = 0; r < ROWS - 3; r++) {
        for (let c = 0; c < COLS - 3; c++) {
            const window = [boardState[r+3][c], boardState[r+2][c+1], boardState[r+1][c+2], boardState[r][c+3]];
            score += evaluateWindow(window, player);
        }
    }

    return score;
}

function minimax(boardState, depth, alpha, beta, maximizingPlayer) {
    const validLocations = getValidLocations(boardState);
    const isTerminal = isTerminalNode(boardState);

    if (depth === 0 || isTerminal) {
        if (isTerminal) {
            if (checkWinState(boardState, PLAYER_2)) return { column: null, score: 100000000 };
            if (checkWinState(boardState, PLAYER_1)) return { column: null, score: -100000000 };
            return { column: null, score: 0 }; // Draw
        } else {
            return { column: null, score: scorePosition(boardState, PLAYER_2) };
        }
    }

    // Search optimal order for alpha-beta pruning (center outwards)
    const optimalOrder = [3, 2, 4, 1, 5, 0, 6];

    if (maximizingPlayer) {
        let value = -Infinity;
        let column = validLocations[0];
        // Pick random valid as fallback just in case
        column = validLocations[Math.floor(Math.random() * validLocations.length)];
        
        for (let col of optimalOrder) {
            if (validLocations.includes(col)) {
                let row = getAvailableRowState(boardState, col);
                let bCopy = copyBoard(boardState);
                bCopy[row][col] = PLAYER_2;
                
                let newScore = minimax(bCopy, depth - 1, alpha, beta, false).score;
                if (newScore > value) {
                    value = newScore;
                    column = col;
                }
                alpha = Math.max(alpha, value);
                if (alpha >= beta) break;
            }
        }
        return { column, score: value };
    } else { // Minimizing player
        let value = Infinity;
        let column = validLocations[0];
        column = validLocations[Math.floor(Math.random() * validLocations.length)];

        for (let col of optimalOrder) {
            if (validLocations.includes(col)) {
                let row = getAvailableRowState(boardState, col);
                let bCopy = copyBoard(boardState);
                bCopy[row][col] = PLAYER_1;
                
                let newScore = minimax(bCopy, depth - 1, alpha, beta, true).score;
                if (newScore < value) {
                    value = newScore;
                    column = col;
                }
                beta = Math.min(beta, value);
                if (alpha >= beta) break;
            }
        }
        return { column, score: value };
    }
}

// Event Listeners for controls
resetBtn.addEventListener('click', initGame);
playAgainBtn.addEventListener('click', initGame);
difficultySelect.addEventListener('change', () => {
    if (board.flat().every(cell => cell === EMPTY)) {
        // Just changed difficulty at start
    } else if (confirm("Start a new game with new difficulty?")) {
        initGame();
    } else {
        // Did not confirm
    }
});

// Start
initGame();
