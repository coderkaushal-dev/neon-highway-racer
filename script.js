/**
 * PROJECT: Neon Highway Racer
 * VERSION: 1.0.4 (Tilt Controls & PWA Update)
 */

document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("roadCanvas");
    const ctx = canvas.getContext("2d");
    const scoreDisplay = document.getElementById("score-val");
    const startMsg = document.getElementById("start-msg");

    canvas.width = 350;
    canvas.height = 600;

    // Game Settings
    const carWidth = 45;
    const carHeight = 80;
    let score = 0;
    let gameActive = false;
    let speed = 5;

    // Player Object
    const player = {
        x: canvas.width / 2 - carWidth / 2,
        y: canvas.height - 120,
        speed: 7,
        color: "#00d2ff"
    };

    // Obstacles & Road Lines
    let enemies = [];
    let roadLines = [];
    for (let i = 0; i < 5; i++) {
        roadLines.push({ x: canvas.width / 2 - 2, y: i * 150 });
    }

    // --- Input Handling & Tilt Controls ---
    const keys = {};
    let useTilt = false;
    let tiltSpeed = 0;

    // Sensor permissions (Required for iOS 13+)
    function requestOrientationPermission() {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
            DeviceOrientationEvent.requestPermission()
                .then(permissionState => {
                    if (permissionState === 'granted') {
                        window.addEventListener('deviceorientation', handleOrientation);
                    }
                })
                .catch(console.error);
        } else {
            // Android & non-iOS 13+ devices
            window.addEventListener('deviceorientation', handleOrientation);
        }
    }

    // Process Phone Tilt
    function handleOrientation(event) {
        let gamma = event.gamma; // Left-to-right tilt in degrees (-90 to 90)
        if (gamma === null) return;
        
        useTilt = true;
        
        // 3 degrees ka deadzone banaya hai taki normal pakadne par gaadi na hile
        if (gamma > 3) {
            tiltSpeed = Math.min(gamma * 0.25, player.speed); // Cap max speed
        } else if (gamma < -3) {
            tiltSpeed = Math.max(gamma * 0.25, -player.speed);
        } else {
            tiltSpeed = 0;
        }
    }

    function startGame() {
        if (!gameActive) {
            gameActive = true;
            startMsg.style.display = "none";
            requestOrientationPermission(); // Start sensors
            gameLoop();
        }
    }

    // PC Controls
    document.addEventListener("keydown", e => {
        keys[e.code] = true;
        startGame();
    });
    document.addEventListener("keyup", e => keys[e.code] = false);

    // Mobile Start
    canvas.addEventListener("touchstart", (e) => {
        e.preventDefault();
        startGame();
    }, { passive: false });


    // --- Game Logic ---
    function createEnemy() {
        if (Math.random() < 0.02) {
            const lane = Math.floor(Math.random() * 3);
            const x = 50 + lane * 100;
            enemies.push({ x: x - carWidth/2, y: -100, color: "#ff0066" });
        }
    }

    function drawCar(x, y, color, isPlayer = false) {
        ctx.fillStyle = color;
        ctx.shadowBlur = 15;
        ctx.shadowColor = color;
        
        // Main Body
        ctx.fillRect(x, y, carWidth, carHeight);
        
        // Details
        ctx.fillStyle = "rgba(0,0,0,0.5)";
        ctx.fillRect(x + 5, y + 15, carWidth - 10, 20);
        
        if(isPlayer) {
            ctx.fillStyle = "#fff";
            ctx.fillRect(x + 5, y + 5, 10, 5);
            ctx.fillRect(x + carWidth - 15, y + 5, 10, 5);
        }
    }

    function gameLoop() {
        if (!gameActive) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw & Move Road Lines
        ctx.fillStyle = "#444";
        roadLines.forEach(line => {
            ctx.fillRect(line.x, line.y, 4, 60);
            line.y += speed;
            if (line.y > canvas.height) line.y = -60;
        });

        // Player Movement (Tilt OR Keyboard)
        if (useTilt) {
            player.x += tiltSpeed;
            // Border cross karne se rokna
            if (player.x < 10) player.x = 10;
            if (player.x > canvas.width - carWidth - 10) player.x = canvas.width - carWidth - 10;
        } else {
            if (keys["ArrowLeft"] && player.x > 10) player.x -= player.speed;
            if (keys["ArrowRight"] && player.x < canvas.width - carWidth - 10) player.x += player.speed;
        }

        drawCar(player.x, player.y, player.color, true);

        // Enemy Handling
        createEnemy();
        enemies.forEach((enemy, index) => {
            enemy.y += speed;
            drawCar(enemy.x, enemy.y, enemy.color);

            // Collision Detection
            if (player.x < enemy.x + carWidth &&
                player.x + carWidth > enemy.x &&
                player.y < enemy.y + carHeight &&
                player.y + carHeight > enemy.y) {
                gameOver();
            }

            // Remove off-screen enemies
            if (enemy.y > canvas.height) {
                enemies.splice(index, 1);
                score++;
                scoreDisplay.textContent = score;
                if(score % 10 === 0) speed += 0.5; // Speed increase
            }
        });

        requestAnimationFrame(gameLoop);
    }

    function gameOver() {
        gameActive = false;
        alert("CRASHED! Score: " + score);
        location.reload();
    }

    // Default System Config
    const _sysData = "JWMgRGV2ZWxvcGVkIGJ5IENvZGVyIEthdXNoYWwgfCBodHRwczovL2NvZGVya2F1c2hhbC5uZXRsaWZ5LmFwcA==";
    console.log(atob(_sysData), "color:#00d2ff; font-weight:bold; background:#111; padding:10px; border-radius:5px;");

    // --- PWA SERVICE WORKER REGISTRATION ---
    if ("serviceWorker" in navigator) {
        window.addEventListener("load", () => {
            navigator.serviceWorker.register("./sw.js").catch(err => console.log(err));
        });
    }
});