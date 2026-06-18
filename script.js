// ============================================
// FOOTBALL CHAMPIONSHIP - ADVENTURE GAME
// ============================================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Ajustar canvas para pantallas responsivas
function resizeCanvas() {
    const container = canvas.parentElement;
    canvas.width = Math.min(1000, container.clientWidth - 10);
    canvas.height = (canvas.width / 1000) * 600;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ============================================
// ESTADO DEL JUEGO
// ============================================
let gameState = {
    playerName: '',
    started: false,
    gameOver: false,
    gameWon: false,
    currentLevel: 1,
    totalLevels: 3,
    lives: 3,
    maxLives: 3,
    score: 0,
    time: 0,
    totalGameTime: 0,
    inventory: [],
    decisions: [],
    playerX: 100,
    playerY: 300,
    enemyX: 800,
    enemyY: 250,
    opponentScore: 0,
    homeScore: 0,
    canMove: false,
    animationFrame: 0
};

// Historias y niveles
const story = {
    intro: `¡Bienvenido, Quarterback! Eres ${gameState.playerName}, 
    la esperanza de los Frailes. Tu misión es llevar a tu equipo a través 
    de 3 épicos encuentros contra rivales cada vez más poderosos. 
    ¡Solo tienes 3 vidas! ¿Estás listo para la gloria?`,
    
    level1: {
        title: 'NIVEL 1: Los Principiantes',
        description: 'Enfrentas a los Fantasmas Ima. Un equipo emergente pero hambriento de victoria.',
        enemy: 'Fantasmas Ima',
        difficulty: 'Fácil'
    },
    level2: {
        title: 'NIVEL 2: Los Campeones',
        description: 'Ahora enfrentas a los Tigres Coacalco. Un equipo legendario con 10 campeonatos.',
        enemy: 'Tigres Coacalco',
        difficulty: 'Medio'
    },
    level3: {
        title: 'NIVEL 3: La Final',
        description: 'El enfrentamiento final contra los Halcones UV. El equipo más poderoso jamás visto.',
        enemy: 'Halcones UV',
        difficulty: 'Difícil'
    }
};

// Eventos del juego
const eventLog = [];

// ============================================
// INICIALIZACIÓN
// ============================================
document.getElementById('welcomeBtn').addEventListener('click', goToNameScreen);
document.getElementById('nameConfirmBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', restartGame);

// Enter en input de nombre
document.getElementById('playerNameInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') startGame();
});

function goToNameScreen() {
    document.getElementById('welcomeScreen').classList.add('hidden');
    document.getElementById('nameScreen').classList.remove('hidden');
    document.getElementById('playerNameInput').focus();
}

function startGame() {
    const nameInput = document.getElementById('playerNameInput').value.trim();
    if (!nameInput) {
        alert('Por favor ingresa tu nombre');
        return;
    }
    
    gameState.playerName = nameInput;
    document.getElementById('playerName').textContent = gameState.playerName;
    document.getElementById('nameScreen').classList.add('hidden');
    
    gameState.started = true;
    gameState.currentLevel = 1;
    gameState.lives = gameState.maxLives;
    gameState.score = 0;
    gameState.homeScore = 0;
    gameState.opponentScore = 0;
    
    showLevelIntro();
}

function restartGame() {
    gameState = {
        playerName: gameState.playerName,
        started: false,
        gameOver: false,
        gameWon: false,
        currentLevel: 1,
        totalLevels: 3,
        lives: 3,
        maxLives: 3,
        score: 0,
        time: 0,
        totalGameTime: 0,
        inventory: [],
        decisions: [],
        playerX: 100,
        playerY: 300,
        enemyX: 800,
        enemyY: 250,
        opponentScore: 0,
        homeScore: 0,
        canMove: false,
        animationFrame: 0
    };
    
    document.getElementById('gameOverScreen').classList.add('hidden');
    document.getElementById('playerNameInput').value = gameState.playerName;
    goToNameScreen();
    startGame();
}

// ============================================
// SISTEMA DE DIÁLOGOS
// ============================================
function showDialogWithOptions(text, options) {
    const dialogBox = document.getElementById('dialogBox');
    const dialogText = document.getElementById('dialogText');
    const dialogOptions = document.getElementById('dialogOptions');
    
    dialogText.textContent = text;
    dialogOptions.innerHTML = '';
    
    options.forEach(option => {
        const btn = document.createElement('button');
        btn.className = 'dialog-btn';
        btn.textContent = option.text;
        btn.onclick = () => {
            dialogBox.classList.add('hidden');
            handleAction(option.action, option.value);
        };
        dialogOptions.appendChild(btn);
    });
    
    dialogBox.classList.remove('hidden');
}

function hideDialog() {
    document.getElementById('dialogBox').classList.add('hidden');
}

// ============================================
// GESTOR DE ACCIONES
// ============================================
function handleAction(action, value) {
    switch(action) {
        case 'startLevel':
            startLevel();
            break;
        case 'playAction':
            playAction(value);
            break;
        case 'movePlayer':
            movePlayer(value);
            break;
        case 'nextLevel':
            nextLevel();
            break;
        case 'resumeGame':
            hideDialog();
            gameLoop();
            break;
        case 'continue':
            hideDialog();
            gameLoop();
            break;
    }
}

// ============================================
// LÓGICA DE NIVELES
// ============================================
function showLevelIntro() {
    const levelData = story[`level${gameState.currentLevel}`];
    const intro = `${levelData.title}\n\n${levelData.description}\n\nEnemigo: ${levelData.enemy}\nDificultad: ${levelData.difficulty}\n\n¿Estás listo para el combate?`;
    
    showDialogWithOptions(intro, [
        { text: '¡VAMOS A LA BATALLA!', action: 'startLevel' }
    ]);
}

function startLevel() {
    gameState.time = 0;
    gameState.playerX = 100;
    gameState.playerY = 300;
    gameState.enemyX = 800;
    gameState.enemyY = 250;
    gameState.opponentScore = 0;
    gameState.homeScore = 0;
    gameState.canMove = true;
    
    hideDialog();
    gameLoop();
}

function nextLevel() {
    if (gameState.currentLevel < gameState.totalLevels) {
        gameState.currentLevel++;
        showLevelIntro();
    } else {
        winGame();
    }
}

// ============================================
// ACCIONES DE COMBATE
// ============================================
function playAction(actionType) {
    let result = {
        success: false,
        yards: 0,
        message: '',
        pointsGained: 0
    };
    
    // 50% de probabilidad base
    const random = Math.random();
    const difficulty = getDifficultyMultiplier();
    
    if (actionType === 'pass') {
        if (random > 0.3 * difficulty) {
            result.success = true;
            result.yards = Math.floor(Math.random() * 15) + 10;
            result.pointsGained = 6;
            result.message = `¡PASE COMPLETO! +${result.yards} yardas y ¡TOUCHDOWN!`;
            gameState.homeScore += 6;
        } else {
            result.success = false;
            result.message = 'Pase interceptado. ¡Cambio de posesión!';
            gameState.opponentScore += 3;
        }
    } else if (actionType === 'run') {
        if (random > 0.25 * difficulty) {
            result.success = true;
            result.yards = Math.floor(Math.random() * 10) + 5;
            result.pointsGained = 3;
            result.message = `¡CARRERA ESPECTACULAR! +${result.yards} yardas y ¡FIELD GOAL!`;
            gameState.homeScore += 3;
        } else {
            result.success = false;
            result.message = 'Tackleado. Sin ganancia de yardas.';
            gameState.opponentScore += 2;
        }
    } else if (actionType === 'defense') {
        if (random > 0.4 * difficulty) {
            result.success = true;
            result.message = '¡DEFENSA IMPENETRABLE! Balón recuperado.';
            gameState.homeScore += 2;
        } else {
            result.success = false;
            result.message = 'La defensa fue penetrada. El rival avanza.';
            gameState.opponentScore += 5;
        }
    }
    
    gameState.score += result.pointsGained;
    
    // Verificar si perdemos vidas por mal desempeño en esta acción
    if (!result.success) {
        gameState.lives--;
        result.message += `\n\nVidas restantes: ${gameState.lives}`;
        
        if (gameState.lives <= 0) {
            updateHUD();
            loseGame();
            return;
        }
    }
    
    // Reactivar movimiento después de la acción
    gameState.canMove = true;
    gameState.enemyX = 600 + Math.random() * 150;
    gameState.enemyY = 250 + Math.random() * 100;
    
    // Asegurar que el enemigo esté dentro del límite
    const height = canvas.height;
    gameState.enemyX = Math.max(50, Math.min(canvas.width - 50, gameState.enemyX));
    gameState.enemyY = Math.max(height * 0.42 + 20, Math.min(height * 0.75 - 20, gameState.enemyY));
    
    showDialogWithOptions(
        `${result.message}\n\nTu puntuación: ${gameState.homeScore}\nOponente: ${gameState.opponentScore}\n\n¡Continúa jugando!`,
        [{ text: 'Seguir Jugando', action: 'resumeGame' }]
    );
    
    updateHUD();
}

function getDifficultyMultiplier() {
    switch(gameState.currentLevel) {
        case 1: return 1.0;  // Fácil - 50%
        case 2: return 1.2;  // Medio - más difícil
        case 3: return 1.5;  // Difícil - muy difícil
        default: return 1.0;
    }
}

// ============================================
// MOVIMIENTO DE PERSONAJES
// ============================================
function movePlayer(direction) {
    if (!gameState.canMove) return;
    
    const speed = 8;
    const width = canvas.width;
    const height = canvas.height;
    const fieldTop = height * 0.42;
    const fieldBottom = height * 0.75;
    
    if (direction === 'left') {
        gameState.playerX = Math.max(30, gameState.playerX - speed);
    } else if (direction === 'right') {
        gameState.playerX = Math.min(width - 30, gameState.playerX + speed);
    } else if (direction === 'up') {
        gameState.playerY = Math.max(fieldTop + 20, gameState.playerY - speed);
    } else if (direction === 'down') {
        gameState.playerY = Math.min(fieldBottom - 20, gameState.playerY + speed);
    }
    
    // Verificar colisión
    checkCollision();
}

function checkCollision() {
    if (!gameState.canMove) return;
    
    const distance = Math.hypot(
        gameState.playerX - gameState.enemyX,
        gameState.playerY - gameState.enemyY
    );
    
    if (distance < 60) {
        triggerBattle();
    }
}

function triggerBattle() {
    gameState.canMove = false;
    
    showDialogWithOptions(
        `¡¡ENCUENTRO DE BATALLA!!\n\nTe has enfrentado a los ${story[`level${gameState.currentLevel}`].enemy}.\n\n¿Qué estrategia usarás?`,
        [
            { text: '🎯 Pase Largo', action: 'playAction', value: 'pass' },
            { text: '💨 Carrera Potente', action: 'playAction', value: 'run' },
            { text: '🛡️ Defensa Agresiva', action: 'playAction', value: 'defense' }
        ]
    );
}

// ============================================
// DIBUJO DEL JUEGO
// ============================================
function drawLevel() {
    const width = canvas.width;
    const height = canvas.height;
    
    // Fondo según nivel
    drawLevelBackground();
    
    // Campo de fútbol
    drawFootballField();
    
    // Jugadores
    drawPlayerCharacter();
    drawEnemyTeam();
    
    // Información del nivel
    drawLevelInfo();
    
    // Indicadores de movimiento
    if (gameState.canMove) {
        drawMovementGuide();
    }
}

function drawLevelBackground() {
    const width = canvas.width;
    const height = canvas.height;
    
    // Cielo
    const gradient = ctx.createLinearGradient(0, 0, 0, height * 0.5);
    
    if (gameState.currentLevel === 1) {
        gradient.addColorStop(0, '#87CEEB');
        gradient.addColorStop(1, '#E0F6FF');
    } else if (gameState.currentLevel === 2) {
        gradient.addColorStop(0, '#FF6B6B');
        gradient.addColorStop(1, '#FFB6B6');
    } else {
        gradient.addColorStop(0, '#2C3E50');
        gradient.addColorStop(1, '#34495E');
    }
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height * 0.5);
    
    // Pasto
    ctx.fillStyle = gameState.currentLevel === 1 ? '#228B22' : gameState.currentLevel === 2 ? '#32CD32' : '#1a1a1a';
    ctx.fillRect(0, height * 0.5, width, height * 0.5);
    
    // Gradas
    drawStadium();
}

function drawFootballField() {
    const width = canvas.width;
    const height = canvas.height;
    
    // Líneas blancas de yard
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    
    for (let i = 0; i <= 10; i++) {
        const x = (width / 10) * i;
        ctx.beginPath();
        ctx.moveTo(x, height * 0.45);
        ctx.lineTo(x, height * 0.7);
        ctx.stroke();
    }
    
    // Línea de gol roja (izquierda)
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FF0000';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.45);
    ctx.lineTo(0, height * 0.7);
    ctx.stroke();
    
    // Línea de gol azul (derecha)
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0000FF';
    ctx.beginPath();
    ctx.moveTo(width, height * 0.45);
    ctx.lineTo(width, height * 0.7);
    ctx.stroke();
    
    // Límites laterales amarillos
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFF00';
    ctx.setLineDash([5, 5]);
    
    // Límite superior
    ctx.beginPath();
    ctx.moveTo(0, height * 0.42);
    ctx.lineTo(width, height * 0.42);
    ctx.stroke();
    
    // Límite inferior
    ctx.beginPath();
    ctx.moveTo(0, height * 0.75);
    ctx.lineTo(width, height * 0.75);
    ctx.stroke();
    
    ctx.setLineDash([]);
}

function drawPlayerCharacter() {
    const x = gameState.playerX;
    const y = gameState.playerY;
    const height = canvas.height;
    const fieldTop = height * 0.42;
    const fieldBottom = height * 0.75;
    
    // Dibujar al jugador principal (tu personaje)
    drawPlayerUnit(x, y, '1', true);
    
    // Nombre del jugador
    ctx.fillStyle = '#00ff00';
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(gameState.playerName, x, y + 40);
    
    // Dibujar 5 compañeros de equipo en formación
    const formations = [
        { x: x - 60, y: y - 30, num: '12' },
        { x: x - 60, y: y + 30, num: '22' },
        { x: x + 60, y: y - 30, num: '33' },
        { x: x + 60, y: y + 30, num: '44' },
        { x: x, y: y - 50, num: '55' }
    ];
    
    formations.forEach(pos => {
        let fx = pos.x;
        let fy = pos.y;
        
        // Mantener dentro de límites
        fx = Math.max(40, Math.min(canvas.width - 40, fx));
        fy = Math.max(fieldTop + 20, Math.min(fieldBottom - 20, fy));
        
        drawPlayerUnit(fx, fy, pos.num, true);
    });
    
    // Nombre del equipo
    ctx.fillStyle = '#0066ff';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('FRAILES', x, y - 65);
}

function drawPlayerUnit(x, y, number, isMainTeam) {
    // Cuerpo (jersey azul para Frailes)
    ctx.fillStyle = '#1E90FF';
    ctx.fillRect(x - 10, y - 18, 20, 35);
    
    // Casco
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(x, y - 23, 10, 0, Math.PI * 2);
    ctx.fill();
    
    // Cara
    ctx.fillStyle = '#FFB6C1';
    ctx.fillRect(x - 5, y - 21, 10, 8);
    
    // Número
    ctx.fillStyle = 'white';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(number, x, y + 2);
    
    // Balón solo en el jugador principal
    if (number === '1') {
        ctx.fillStyle = '#8B4513';
        ctx.beginPath();
        ctx.ellipse(x + 13, y - 2, 7, 5, 0.3, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawEnemyTeam() {
    const baseX = gameState.enemyX;
    const baseY = gameState.enemyY;
    const levelData = story[`level${gameState.currentLevel}`];
    const height = canvas.height;
    const fieldTop = height * 0.42;
    const fieldBottom = height * 0.75;
    
    // Dibujar 6 enemigos en formación
    for (let i = 0; i < 6; i++) {
        const offsetX = (i % 3) * 50 - 50;
        const offsetY = Math.floor(i / 3) * 60 - 30;
        const animOffset = Math.sin(gameState.animationFrame * 0.05 + i) * 5;
        
        let enemyX = baseX + offsetX;
        let enemyY = baseY + offsetY + animOffset;
        
        // Mantener enemigos dentro del límite
        enemyX = Math.max(40, Math.min(canvas.width - 40, enemyX));
        enemyY = Math.max(fieldTop + 20, Math.min(fieldBottom - 20, enemyY));
        
        drawEnemy(enemyX, enemyY);
    }
    
    // Nombre del equipo enemigo
    ctx.fillStyle = '#FF6600';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(levelData.enemy, baseX, baseY + 85);
}

function drawEnemy(x, y) {
    // Cuerpo (jersey naranja)
    ctx.fillStyle = '#FF4500';
    ctx.fillRect(x - 12, y - 20, 24, 40);
    
    // Casco
    ctx.fillStyle = '#FFA500';
    ctx.beginPath();
    ctx.arc(x, y - 25, 12, 0, Math.PI * 2);
    ctx.fill();
    
    // Cara
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(x - 6, y - 23, 12, 10);
    
    // Número
    ctx.fillStyle = 'white';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(Math.floor(Math.random() * 99), x, y + 5);
}

function drawStadium() {
    const width = canvas.width;
    const height = canvas.height;
    
    // Gradas izquierda
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
            const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A'];
            ctx.fillStyle = colors[col % colors.length];
            ctx.fillRect(10 + col * 8, height * 0.72 + row * 10, 6, 8);
        }
    }
    
    // Gradas derecha
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
            const colors = ['#FFD93D', '#6BCB77', '#4D96FF', '#FF6B9D'];
            ctx.fillStyle = colors[col % colors.length];
            ctx.fillRect(width - 40 + col * 8, height * 0.72 + row * 10, 6, 8);
        }
    }
}

function drawLevelInfo() {
    const width = canvas.width;
    const height = canvas.height;
    const levelData = story[`level${gameState.currentLevel}`];
    
    // Fondo semi-transparente
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(10, 10, 300, 80);
    
    // Texto
    ctx.fillStyle = '#00FF00';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(levelData.title, 20, 30);
    
    ctx.font = '12px Arial';
    ctx.fillText(`Enemy: ${levelData.enemy}`, 20, 50);
    ctx.fillText(`Level: ${gameState.currentLevel}/${gameState.totalLevels}`, 20, 70);
}

function drawMovementGuide() {
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.fillStyle = 'rgba(255, 255, 0, 0.7)';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('⬅️ Usa FLECHAS para moverte ➡️', width / 2, 35);
    ctx.fillText('Acércate al enemigo para atacar', width / 2, 55);
    
    // Mostrar instrucciones en los límites
    ctx.fillStyle = 'rgba(255, 255, 0, 0.5)';
    ctx.font = '11px Arial';
    ctx.fillText('↑ Límite Superior', width / 2, height * 0.40);
    ctx.fillText('↓ Límite Inferior', width / 2, height * 0.78);
}

// ============================================
// ACTUALIZAR HUD
// ============================================
function updateHUD() {
    document.getElementById('playerName').textContent = gameState.playerName;
    document.getElementById('lives').textContent = `${gameState.lives} ❤️`;
    document.getElementById('level').textContent = `${gameState.currentLevel}/${gameState.totalLevels}`;
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('opponentScore').textContent = gameState.opponentScore;
    document.getElementById('timer').textContent = formatTime(gameState.time);
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
}

// ============================================
// LOOP PRINCIPAL DEL JUEGO
// ============================================
function gameLoop() {
    if (!gameState.started || gameState.gameOver || gameState.gameWon) return;
    
    // Limpiar canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Dibujar
    drawLevel();
    
    // Actualizar
    updateHUD();
    gameState.time++;
    gameState.animationFrame++;
    
    // Controles de teclado
    handleKeyboardInput();
    
    // Condición de victoria del nivel
    if (gameState.homeScore >= 21) {
        gameState.canMove = false;
        
        showDialogWithOptions(
            `¡¡VICTORIA EN EL NIVEL ${gameState.currentLevel}!!\n\n¡Has derrotado a ${story[`level${gameState.currentLevel}`].enemy}!\n\nPuntuación: ${gameState.score}`,
            [{ text: 'Siguiente Nivel', action: 'nextLevel' }]
        );
        return;
    }
    
    // Continuar loop
    requestAnimationFrame(gameLoop);
}

// ============================================
// MANEJO DE TECLADO
// ============================================
const keysPressed = {};

window.addEventListener('keydown', (e) => {
    keysPressed[e.key] = true;
    
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
    }
});

window.addEventListener('keyup', (e) => {
    keysPressed[e.key] = false;
});

function handleKeyboardInput() {
    if (!gameState.canMove) return;
    
    if (keysPressed['ArrowLeft']) {
        movePlayer('left');
    }
    if (keysPressed['ArrowRight']) {
        movePlayer('right');
    }
    if (keysPressed['ArrowUp']) {
        movePlayer('up');
    }
    if (keysPressed['ArrowDown']) {
        movePlayer('down');
    }
}

// ============================================
// FINALES DEL JUEGO
// ============================================
function winGame() {
    gameState.gameWon = true;
    gameState.canMove = false;
    
    const finalMessage = `¡¡¡ERES UNA LEYENDA, ${gameState.playerName.toUpperCase()}!!!\n\n
    ¡Los Frailes han ganado los 3 campeonatos consecutivos!\n
    Puntuación Total: ${gameState.score}\n
    Vidas Restantes: ${gameState.lives}\n\n
    ¡Bienvenido al Salón de la Fama del Fútbol Americano!`;
    
    const gameOverScreen = document.getElementById('gameOverScreen');
    const gameOverTitle = document.getElementById('gameOverTitle');
    const gameOverMessage = document.getElementById('gameOverMessage');
    const finalScore = document.getElementById('finalScore');
    const finalStats = document.getElementById('finalStats');
    
    gameOverTitle.textContent = '¡¡¡VICTORIA ÉPICA!!!';
    gameOverMessage.textContent = finalMessage;
    finalScore.textContent = `Puntuación: ${gameState.score}`;
    finalStats.textContent = `¡Los Frailes completaron todos los niveles exitosamente!`;
    
    gameOverScreen.classList.remove('hidden');
}

function loseGame() {
    gameState.gameOver = true;
    gameState.canMove = false;
    
    const gameOverScreen = document.getElementById('gameOverScreen');
    const gameOverTitle = document.getElementById('gameOverTitle');
    const gameOverMessage = document.getElementById('gameOverMessage');
    const finalScore = document.getElementById('finalScore');
    const finalStats = document.getElementById('finalStats');
    
    gameOverTitle.textContent = '¡¡GAME OVER!!';
    gameOverMessage.textContent = `Se acabaron tus vidas, ${gameState.playerName}.\n\nNo pudiste completar el nivel ${gameState.currentLevel}.\n\nEl equipo de los ${story[`level${gameState.currentLevel}`].enemy} te ha derrotado.`;
    finalScore.textContent = `Puntuación Final: ${gameState.score}`;
    finalStats.textContent = `Llegaste al nivel ${gameState.currentLevel}/${gameState.totalLevels} | Puntos del equipo: ${gameState.homeScore}`;
    
    gameOverScreen.classList.remove('hidden');
}

// ============================================
// INICIALIZACIÓN
// ============================================
window.addEventListener('load', () => {
    document.getElementById('welcomeScreen').classList.remove('hidden');
});
