const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const GROUND_Y = 210;
const GRAVITY = 0.55;
const JUMP_STRENGTH = -13;
const BASE_SPEED = 4;

// pre-bake a rough ground path so it doesn't flicker each frame
const groundPoints = (() => {
    const pts = [];
    for (let x = 0; x <= canvas.width; x += 3) {
        pts.push({ x, y: GROUND_Y + (Math.random() * 3 - 1.5) });
    }
    return pts;
})();

const dino = {
    x: 60,
    y: GROUND_Y - 60,
    width: 40,
    height: 60,
    velocity: 0,
    isOnGround: true,
};

let obstacles = [];
let score = 0;
let highScore = 0;
let gameOver = false;
let gameStarted = false;
let frameCount = 0;
let speed = BASE_SPEED;
let animId = null;

const scoreDisplay = document.getElementById('score-display');
const highScoreDisplay = document.getElementById('high-score-display');
const overlay = document.getElementById('overlay');
const overlayMessage = document.getElementById('overlay-message');
const restartBtn = document.getElementById('restart-btn');

function loadHighScore() {
    const saved = localStorage.getItem('dinoHighScore');
    if (saved) highScore = parseInt(saved, 10);
    highScoreDisplay.textContent = `Best: ${Math.floor(highScore / 5)}`;
}

function saveHighScore() {
    localStorage.setItem('dinoHighScore', String(highScore));
}

function init() {
    loadHighScore();
    document.addEventListener('keydown', onKeyDown);
    restartBtn.addEventListener('click', resetGame);
    draw();
}

function onKeyDown(e) {
    if (e.code !== 'Space' && e.code !== 'ArrowUp') return;
    e.preventDefault();

    if (!gameStarted) {
        startGame();
    } else if (gameOver) {
        resetGame();
    } else if (dino.isOnGround) {
        handleJump();
    }
}

function startGame() {
    gameStarted = true;
    overlay.classList.add('hidden');
    gameLoop();
}

function handleJump() {
    dino.velocity = JUMP_STRENGTH;
    dino.isOnGround = false;
}

function spawnObstacle() {
    const h = 30 + Math.floor(Math.random() * 40);
    const w = 18 + Math.floor(Math.random() * 16);
    obstacles.push({
        x: canvas.width + 10,
        y: GROUND_Y - h,
        width: w,
        height: h,
    });
}

function checkCollision(a, b) {
    const shrink = 6;
    return (
        a.x + shrink < b.x + b.width &&
        a.x + a.width - shrink > b.x &&
        a.y + shrink < b.y + b.height &&
        a.y + a.height - shrink > b.y
    );
}

function update() {
    frameCount++;

    dino.velocity += GRAVITY;
    dino.y += dino.velocity;

    if (dino.y + dino.height >= GROUND_Y) {
        dino.y = GROUND_Y - dino.height;
        dino.velocity = 0;
        dino.isOnGround = true;
    }

    speed = BASE_SPEED + Math.floor(score / 300) * 0.6;

    const spawnInterval = Math.max(55, 100 - Math.floor(score / 150) * 5);
    if (frameCount % spawnInterval === 0 && Math.random() < 0.65) {
        spawnObstacle();
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].x -= speed;

        if (obstacles[i].x + obstacles[i].width < 0) {
            obstacles.splice(i, 1);
            continue;
        }

        if (checkCollision(dino, obstacles[i])) {
            endGame();
            return;
        }
    }

    score++;
    if (score > highScore) {
        highScore = score;
        saveHighScore();
    }
    updateScore();
}

function updateScore() {
    const displayed = Math.floor(score / 5);
    const displayedBest = Math.floor(highScore / 5);
    scoreDisplay.textContent = `Score: ${displayed}`;
    highScoreDisplay.textContent = `Best: ${displayedBest}`;
}

function drawGrain() {
    for (let i = 0; i < 180; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.07})`;
        ctx.fillRect(x, y, 1, 1);
    }
}

function drawRoughGround() {
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(groundPoints[0].x, groundPoints[0].y);
    for (let i = 1; i < groundPoints.length; i++) {
        ctx.lineTo(groundPoints[i].x, groundPoints[i].y);
    }
    ctx.stroke();

    // second shadow line underneath for depth
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(groundPoints[0].x, groundPoints[0].y + 3);
    for (let i = 1; i < groundPoints.length; i++) {
        ctx.lineTo(groundPoints[i].x, groundPoints[i].y + 3);
    }
    ctx.stroke();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#0c0c0c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawRoughGround();

    // dino — white with rough stroke outline
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(dino.x, dino.y, dino.width, dino.height);
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
    ctx.strokeRect(dino.x, dino.y, dino.width, dino.height);

    // obstacles — slightly off-white so they read against the dino
    for (const obs of obstacles) {
        ctx.fillStyle = '#d4d4d4';
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        ctx.strokeStyle = '#777';
        ctx.lineWidth = 1;
        ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
    }

    drawGrain();
}

function gameLoop() {
    update();
    draw();
    if (!gameOver) {
        animId = requestAnimationFrame(gameLoop);
    }
}

function endGame() {
    gameOver = true;
    cancelAnimationFrame(animId);
    draw();
    overlayMessage.textContent = `Game Over — Score: ${Math.floor(score / 5)}`;
    restartBtn.classList.remove('hidden');
    overlay.classList.remove('hidden');
}

function resetGame() {
    dino.y = GROUND_Y - dino.height;
    dino.velocity = 0;
    dino.isOnGround = true;
    obstacles = [];
    score = 0;
    frameCount = 0;
    speed = BASE_SPEED;
    gameOver = false;
    overlay.classList.add('hidden');
    gameLoop();
}

init();
