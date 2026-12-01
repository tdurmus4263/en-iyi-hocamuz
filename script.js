const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let drawMode = false;

let lastTouchedCard = null;
let touchCount = 0;
let lastTouchTime = 0;
let fingerInsideCard = false;
let hoverCard = null;
let hoverStart = 0;

let gameStartedAt = Date.now();

let selectedCards = [];
let checkingCards = false;
let gameWon = false;


// =========================
// TIMER
// =========================

const GAME_DURATION = 150000; // 150 sn
let gameOver = false;



function shuffle(array) {

    for (let i = array.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [array[i], array[j]] =
        [array[j], array[i]];
    }
}





// =========================
// CANVAS SIZE
// =========================

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// =========================
// GÖRSELLER
// =========================

const imageFiles = [
    "images/foto1.png",
    "images/foto2.png",
    "images/foto3.png",
    "images/foto4.png",
    "images/foto5.png",
    "images/foto6.png",
    "images/foto7.png",
    "images/foto8.png",
    "images/foto9.png",
    "images/foto10.png"
];

let loadedImages = [];

// HER GÖRSELDEN 2 TANE OLUŞTUR
// HER GÖRSELDEN 2 TANE OLUŞTUR
imageFiles.forEach((src, i) => {

    for (let k = 0; k < 2; k++) {

        const img = new Image();
        img.src = src;

        const index = i * 2 + k;

        loadedImages.push({
            img: img,

            x: 60 + (index % 5) * 260,
            y: 40 + Math.floor(index / 5) * 150,

            w: 180,
            h: 180,

            flipped: false,
            matched: false,
            id: src
        });
    }
});

shuffle(loadedImages);

loadedImages.forEach((obj, index) => {

    obj.x = 60 + (index % 5) * 260;
    obj.y = 40 + Math.floor(index / 5) * 180;
}); 

// =========================
// ÇİZİM SİSTEMİ
// =========================

let drawings = [];
let currentPath = [];
let history = [];
let drawing = false;

let smoothX = null;
let smoothY = null;



// =========================
// HAREKET ALGILAMA
// =========================

// Zafer işareti
function isVictory(landmarks) {

    const indexUp = landmarks[8].y < landmarks[6].y;
    const middleUp = landmarks[12].y < landmarks[10].y;

    const ringDown = landmarks[16].y > landmarks[14].y;
    const pinkyDown = landmarks[20].y > landmarks[18].y;

    return indexUp && middleUp && ringDown && pinkyDown;
}

// Like işareti
function isLike(landmarks) {

    const thumbUp =
        landmarks[4].y < landmarks[3].y &&
        landmarks[4].y < landmarks[8].y;

    const othersDown =
        landmarks[8].y > landmarks[6].y &&
        landmarks[12].y > landmarks[10].y &&
        landmarks[16].y > landmarks[14].y;

    return thumbUp && othersDown;
}

// =========================
// KLAVYE
// =========================

window.addEventListener("keydown", (e) => {

    if (e.code === "Space") {
        drawings = [];
    }

    if (e.key === "Shift") {
        drawMode = true;
    }
});

window.addEventListener("keyup", (e) => {

    if (e.key === "Shift") {
        drawMode = false;
    }
});

// =========================
// ANA ÇİZİM
// =========================

function onResults(results) {

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // =========================
    // KAMERA
    // =========================

    ctx.save();

    ctx.scale(-1, 1);
    ctx.translate(-canvas.width, 0);

    ctx.drawImage(
        results.image,
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.restore();

    // =========================
    // TIMER HESAPLAMA
    // =========================

    const elapsed = Date.now() - gameStartedAt;
    const remaining = Math.max(0, GAME_DURATION - elapsed);

    const seconds = Math.floor(remaining / 1000);

    // Timer yazısı
    ctx.save();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 50px Arial";
    ctx.shadowColor = "#00ffff";
    ctx.shadowBlur = 20;

    ctx.fillText(
        `Süre: ${seconds}`,
        40,
        canvas.height - 40
    );

    ctx.restore();


    const remainingCards = loadedImages.filter(card => !card.matched);

    if (remainingCards.length === 0 && !gameWon) {
        gameWon = true;
    } 

    if (gameWon && !gameOver) {

        gameOver = true;

        const elapsed = Date.now() - gameStartedAt;
        const seconds = Math.floor(elapsed / 1000);

        ctx.fillStyle = "rgba(0,0,0,0.75)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.textAlign = "center";

        ctx.fillStyle = "#00ff99";
        ctx.font = "bold 80px Arial";
        ctx.shadowColor = "#00ff99";
        ctx.shadowBlur = 40;

        ctx.fillText("🎉 TEBRİKLER!", canvas.width / 2, canvas.height / 2 - 60);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 50px Arial";
        ctx.shadowBlur = 0;

        ctx.fillText(`Süre: ${seconds} saniye`, canvas.width / 2, canvas.height / 2 + 20);

        ctx.fillText(`Oyunu tamamladın`, canvas.width / 2, canvas.height / 2 + 90);

        return;
    }

    // =========================
    // SÜRE BİTTİ
    // =========================

    if (remaining <= 0) {

    gameOver = true;

    // Tüm kartları pasif yap
    loadedImages.forEach(card => {
        card.matched = true;
    });

    // Karartma
    ctx.fillStyle = "rgba(0,0,0,0.85)";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    // Yazı
    ctx.fillStyle = "#ff0044";

    ctx.font = "bold 90px Arial";

    ctx.shadowColor = "#ff0044";
    ctx.shadowBlur = 40;

    ctx.textAlign = "center";

    ctx.fillText(
        "SÜRE BİTTİ",
        canvas.width / 2,
        canvas.height / 2
    );

    return;
}

   // =========================
    // MEMORY KARTLARI
    // =========================

    loadedImages.forEach(obj => {
        if (obj.matched) return;

        ctx.save();

        // KART KAPALIYSA
        const showAllCards =
        Date.now() - gameStartedAt < 3000;

        if (!obj.flipped && !showAllCards) {
        
            // Kart arkası
            ctx.fillStyle = "#111";

            ctx.fillRect(
                obj.x,
                obj.y,
                obj.w,
                obj.h
            );

            // Neon çerçeve
            ctx.strokeStyle = "#00ffff";
            ctx.lineWidth = 5;

            ctx.shadowColor = "#00ffff";
            ctx.shadowBlur = 20;

            ctx.strokeRect(
                obj.x,
                obj.y,
                obj.w,
                obj.h
            );

            // Soru işareti
            ctx.shadowBlur = 0;

            ctx.fillStyle = "white";
            ctx.font = "bold 80px Arial";

            ctx.fillText(
                "?",
                obj.x + obj.w / 2 - 20,
                obj.y + obj.h / 2 + 30
            );

        } else {

            // Gerçek görsel
            ctx.drawImage(
                obj.img,
                obj.x,
                obj.y,
                obj.w,
                obj.h
            );
        }

        ctx.restore();
    })
    // =========================
    // VIGNETTE
    // =========================

    const grad = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        0,
        canvas.width / 2,
        canvas.height / 2,
        canvas.width
    );

    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.4)");

    ctx.fillStyle = grad;

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    // =========================
    // NEON ÇİZİMLER
    // =========================

    drawings.forEach(path => {

        if (path.length < 2) return;

        ctx.beginPath();

        ctx.lineWidth = 10;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.strokeStyle = "#ff22cc";

        ctx.shadowColor = "#ff22cc";
        ctx.shadowBlur = 25;

        ctx.moveTo(path[0].x, path[0].y);

        for (let i = 1; i < path.length; i++) {
            ctx.lineTo(path[i].x, path[i].y);
        }

        ctx.stroke();

        // Beyaz merkez
        ctx.shadowBlur = 0;

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;

        ctx.stroke();
    });

    // =========================
    // EL TAKİBİ
    // =========================

    if (
        results.multiHandLandmarks &&
        results.multiHandLandmarks.length > 0
    ) {

        results.multiHandLandmarks.forEach((landmarks, index) => {

            const mirrored = landmarks.map(lm => ({
                ...lm,
                x: 1 - lm.x
            }));

            // El iskeleti
            drawConnectors(
                ctx,
                mirrored,
                HAND_CONNECTIONS,
                {
                    color: "rgba(255,255,255,0.2)",
                    lineWidth: 1
                }
            );

            drawLandmarks(
                ctx,
                mirrored,
                {
                    color: "#ffffff",
                    lineWidth: 1,
                    radius: 2
                }
            );

            // Zafer işareti
            if (isVictory(mirrored)) {

                if (drawings.length > 0) {

                    history = [...drawings];
                    drawings = [];
                }
            }

            // Like işareti
            else if (isLike(mirrored)) {

                if (history.length > 0) {

                    drawings = [...history];
                    history = [];
                }
            }

            // Çizim
            if (index === 0) {

                const finger = mirrored[8];

                const rx = finger.x * canvas.width;
                const ry = finger.y * canvas.height;

                // smoothing
                if (smoothX === null) {

                    smoothX = rx;
                    smoothY = ry;

                } else {

                    smoothX += (rx - smoothX) * 0.35;
                    smoothY += (ry - smoothY) * 0.35;
                }

                // Parmak noktası
                ctx.shadowColor = "#ff22cc";
                ctx.shadowBlur = 30;

                ctx.fillStyle = "#ffffff";

                ctx.beginPath();

                ctx.arc(
                    smoothX,
                    smoothY,
                    8,
                    0,
                    Math.PI * 2
                );

                ctx.fill();


                // =========================
                // KART SEÇME (BEKLETEREK)
                // =========================

                const fingerX = smoothX;
                const fingerY = smoothY;

                let foundCard = false;

                loadedImages.forEach(obj => {

                    if (obj.flipped || obj.matched) return;

                    const inside =
                        fingerX > obj.x &&
                        fingerX < obj.x + obj.w &&
                        fingerY > obj.y &&
                        fingerY < obj.y + obj.h;

                    if (inside) {

                        foundCard = true;

                        // Yeni karta giriş
                        if (hoverCard !== obj) {

                            hoverCard = obj;
                            hoverStart = Date.now();
                        }

                        // Progress efekti
                        const progress =
                            (Date.now() - hoverStart) / 700;

                        // Neon yükleme halkası
                        ctx.beginPath();

                        ctx.strokeStyle = "#00ffff";
                        ctx.lineWidth = 8;

                        ctx.shadowColor = "#00ffff";
                        ctx.shadowBlur = 20;

                        ctx.arc(
                            obj.x + obj.w / 2,
                            obj.y + obj.h / 2,
                            70,
                            -Math.PI / 2,
                            -Math.PI / 2 + Math.PI * 2 * Math.min(progress, 1)
                        );

                        ctx.stroke();

                        // 0.4 saniye beklerse aç
                        if (
                            Date.now() - hoverStart > 400 &&
                            !checkingCards &&
                            !gameOver
                        ) {

                            obj.flipped = true;

                            if (!selectedCards.includes(obj)) {
                            selectedCards.push(obj);
                        }

                            hoverCard = null;
                        }

                        // 2 kart açıldıysa
                        if (selectedCards.length === 2 && !checkingCards) {

                            checkingCards = true;

                            const card1 = selectedCards[0];
                            const card2 = selectedCards[1];

                            setTimeout(() => {

                                // Aynı kartsa yok et
                                if (card1.id === card2.id) {

                                    card1.matched = true;
                                    card2.matched = true;
                                } else {
                                    card1.flipped = false;
                                    card2.flipped = false;
                                }

                                selectedCards = [];
                                checkingCards = false;

                            }, 1000);
                        }
                    }
                    
                });

// Hiçbir kartın üstünde değilse reset
if (!foundCard) {

    hoverCard = null;
}

                // Çizim modu
                if (
                    drawMode &&
                    !isVictory(mirrored)
                ) {

                    if (!drawing) {

                        drawing = true;

                        currentPath = [];
                        drawings.push(currentPath);
                    }

                    currentPath.push({
                        x: smoothX,
                        y: smoothY
                    });

                } else {

                    drawing = false;
                }
            }
        });

    } else {

        smoothX = null;
        drawing = false;
    }
}

// =========================
// MEDIAPIPE
// =========================

const hands = new Hands({
    locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
});

hands.onResults(onResults);

// =========================
// KAMERA
// =========================

const camera = new Camera(video, {

    onFrame: async () => {

        await hands.send({
            image: video
        });
    },

    width: 1280,
    height: 720
});


camera.start();