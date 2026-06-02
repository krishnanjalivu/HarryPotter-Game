const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");

const levelText = document.querySelector("#levelText");
const dangerText = document.querySelector("#dangerText");
const livesText = document.querySelector("#livesText");
const messageText = document.querySelector("#messageText");
const puzzleForm = document.querySelector("#puzzleForm");
const puzzleLabel = document.querySelector("#puzzleLabel");
const answerInput = document.querySelector("#answerInput");
const hintText = document.querySelector("#hintText");
const startOverlay = document.querySelector("#startOverlay");
const endOverlay = document.querySelector("#endOverlay");
const endTitle = document.querySelector("#endTitle");
const endText = document.querySelector("#endText");
const startButton = document.querySelector("#startButton");
const restartButton = document.querySelector("#restartButton");
const soundToggle = document.querySelector("#soundToggle");

const keys = new Set();
const W = canvas.width;
const H = canvas.height;
const TILE = 60;

const levels = [
  {
    name: "The Locked Hall",
    clue: { x: 770, y: 112 },
    portal: { x: 804, y: 430 },
    start: { x: 90, y: 450 },
    color: "#68a9ff",
    riddle: "I open doors but I am not a hand. Hermione whispers me in first year. What spell am I?",
    answers: ["alohomora"],
    hint: "The unlocking charm.",
    traps: [
      { x: 280, y: 310, r: 24, vx: 0, vy: 82, type: "bludger" },
      { x: 510, y: 150, r: 22, vx: 96, vy: 0, type: "snare" },
    ],
  },
  {
    name: "Potions Cellar",
    clue: { x: 142, y: 120 },
    portal: { x: 830, y: 120 },
    start: { x: 85, y: 455 },
    color: "#49b783",
    riddle: "I am brewed, not baked. Too much of me makes a frog sing. What classroom art is this?",
    answers: ["potions", "potion"],
    hint: "Professor Snape would approve.",
    traps: [
      { x: 330, y: 170, r: 25, vx: 0, vy: 96, type: "cauldron" },
      { x: 612, y: 400, r: 26, vx: -90, vy: 0, type: "cauldron" },
      { x: 760, y: 305, r: 22, vx: 0, vy: 88, type: "snare" },
    ],
  },
  {
    name: "The Library Maze",
    clue: { x: 820, y: 425 },
    portal: { x: 116, y: 110 },
    start: { x: 86, y: 452 },
    color: "#e8bf58",
    riddle: "I have pages, secrets, and a bite if you annoy me. What should you search?",
    answers: ["book", "books", "library"],
    hint: "Look where spells sleep on shelves.",
    traps: [
      { x: 245, y: 125, r: 22, vx: 110, vy: 0, type: "book" },
      { x: 480, y: 335, r: 24, vx: 0, vy: -112, type: "book" },
      { x: 690, y: 200, r: 24, vx: -92, vy: 0, type: "bludger" },
    ],
  },
  {
    name: "Forbidden Forest Edge",
    clue: { x: 142, y: 408 },
    portal: { x: 840, y: 420 },
    start: { x: 90, y: 102 },
    color: "#cc3f3f",
    riddle: "I shine without fire, guide without a map, and answer to a wand. What am I?",
    answers: ["lumos", "light"],
    hint: "The spell that lights your path.",
    traps: [
      { x: 250, y: 350, r: 28, vx: 0, vy: -105, type: "snare" },
      { x: 510, y: 165, r: 27, vx: 106, vy: 0, type: "spider" },
      { x: 720, y: 370, r: 23, vx: 0, vy: 100, type: "spider" },
    ],
  },
  {
    name: "The Final Chamber",
    clue: { x: 470, y: 110 },
    portal: { x: 820, y: 428 },
    start: { x: 92, y: 452 },
    color: "#f0f2f4",
    riddle: "The treasure is guarded by friendship, courage, and a scar-shaped spark. Name the boy who rescues you.",
    answers: ["harry", "harry potter"],
    hint: "He arrives on a broom.",
    traps: [
      { x: 210, y: 160, r: 25, vx: 118, vy: 0, type: "curse" },
      { x: 385, y: 395, r: 24, vx: 0, vy: -116, type: "curse" },
      { x: 620, y: 210, r: 27, vx: 96, vy: 0, type: "curse" },
      { x: 780, y: 335, r: 23, vx: 0, vy: 94, type: "curse" },
    ],
  },
];

let state;
let audioEnabled = true;
let audioContext;
let lastTime = 0;
let animationId;

function resetGame() {
  state = {
    levelIndex: 0,
    lives: 3,
    danger: 0,
    phase: "ready",
    foundClue: false,
    solved: false,
    messageTimer: 0,
    winFlight: 0,
    player: { x: 90, y: 450, r: 17, speed: 210 },
    traps: [],
    particles: [],
  };
  loadLevel();
  setMessage("Find the glowing clue before danger fills the room.");
}

function loadLevel() {
  const level = levels[state.levelIndex];
  state.player.x = level.start.x;
  state.player.y = level.start.y;
  state.foundClue = false;
  state.solved = false;
  state.danger = Math.max(0, state.danger - 14);
  state.traps = level.traps.map((trap) => ({ ...trap, minX: 105, maxX: 855, minY: 95, maxY: 455 }));
  puzzleForm.classList.remove("visible");
  answerInput.value = "";
  hintText.textContent = "";
  updateHud();
}

function startGame() {
  startOverlay.classList.add("hidden");
  endOverlay.classList.add("hidden");
  state.phase = "playing";
  lastTime = performance.now();
  playTone(560, 0.08, "triangle");
}

function endGame(won) {
  state.phase = won ? "won" : "lost";
  endTitle.textContent = won ? "You found the treasure!" : "The hunt is over";
  endText.textContent = won
    ? "Harry dives through the moonlight, pulls you onto his broom, and carries you over the towers with the treasure safe."
    : "Voldemort's shadow reached the chamber before you escaped. Try again and keep moving.";
  endOverlay.classList.remove("hidden");
  playTone(won ? 740 : 110, won ? 0.24 : 0.35, won ? "sine" : "sawtooth");
}

function normalizeAnswer(value) {
  return value.trim().toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ");
}

function setMessage(text) {
  messageText.textContent = text;
  state.messageTimer = 2.5;
}

function updateHud() {
  levelText.textContent = `${state.levelIndex + 1} / ${levels.length}`;
  dangerText.textContent = `${Math.round(state.danger)}%`;
  livesText.textContent = `${state.lives}`;
  dangerText.style.color = state.danger > 74 ? "var(--red)" : state.danger > 45 ? "var(--gold)" : "var(--ink)";
}

function damage(reason) {
  if (state.phase !== "playing") return;
  state.lives -= 1;
  state.danger = Math.min(100, state.danger + 16);
  state.player.x = levels[state.levelIndex].start.x;
  state.player.y = levels[state.levelIndex].start.y;
  burst(state.player.x, state.player.y, "#cc3f3f", 18);
  setMessage(reason);
  playTone(170, 0.12, "square");
  if (state.lives <= 0 || state.danger >= 100) {
    endGame(false);
  }
}

function openPuzzle() {
  const level = levels[state.levelIndex];
  state.foundClue = true;
  puzzleLabel.textContent = level.riddle;
  hintText.textContent = level.hint;
  puzzleForm.classList.add("visible");
  answerInput.focus();
  setMessage("A clue reveals a riddle. Solve it to unlock the portal.");
  playTone(650, 0.1, "triangle");
}

function solvePuzzle() {
  const level = levels[state.levelIndex];
  const answer = normalizeAnswer(answerInput.value);
  if (level.answers.includes(answer)) {
    state.solved = true;
    puzzleForm.classList.remove("visible");
    burst(level.portal.x, level.portal.y, level.color, 32);
    setMessage("The portal is open. Reach it before the danger closes in.");
    playTone(880, 0.12, "sine");
  } else {
    state.danger = Math.min(100, state.danger + 18);
    hintText.textContent = `${level.hint} Danger rises after wrong spells.`;
    answerInput.select();
    setMessage("The spell fizzles. Try the riddle again.");
    playTone(145, 0.12, "square");
    if (state.danger >= 100) endGame(false);
  }
  updateHud();
}

function nextLevel() {
  if (state.levelIndex === levels.length - 1) {
    state.winFlight = 0;
    endGame(true);
    return;
  }
  state.levelIndex += 1;
  loadLevel();
  setMessage(`You reached ${levels[state.levelIndex].name}. Find the next clue.`);
  playTone(720, 0.09, "triangle");
}

function update(dt) {
  if (state.phase !== "playing") {
    if (state.phase === "won") state.winFlight += dt;
    updateParticles(dt);
    return;
  }

  const p = state.player;
  let dx = 0;
  let dy = 0;
  if (keys.has("arrowleft") || keys.has("a")) dx -= 1;
  if (keys.has("arrowright") || keys.has("d")) dx += 1;
  if (keys.has("arrowup") || keys.has("w")) dy -= 1;
  if (keys.has("arrowdown") || keys.has("s")) dy += 1;
  if (dx || dy) {
    const length = Math.hypot(dx, dy);
    p.x += (dx / length) * p.speed * dt;
    p.y += (dy / length) * p.speed * dt;
  }
  p.x = clamp(p.x, 50, W - 50);
  p.y = clamp(p.y, 82, H - 50);

  const level = levels[state.levelIndex];
  state.danger = Math.min(100, state.danger + dt * (4.6 + state.levelIndex * 0.9));
  if (state.danger >= 100) damage("Voldemort's shadow found you.");

  for (const trap of state.traps) {
    trap.x += trap.vx * dt;
    trap.y += trap.vy * dt;
    if (trap.x < trap.minX || trap.x > trap.maxX) trap.vx *= -1;
    if (trap.y < trap.minY || trap.y > trap.maxY) trap.vy *= -1;
    if (distance(p, trap) < p.r + trap.r - 4) {
      damage(`A cursed ${trap.type} struck you.`);
      break;
    }
  }

  if (!state.foundClue && distance(p, level.clue) < p.r + 26) openPuzzle();
  if (state.solved && distance(p, level.portal) < p.r + 30) nextLevel();

  if (state.messageTimer > 0) state.messageTimer -= dt;
  updateParticles(dt);
  updateHud();
}

function updateParticles(dt) {
  state.particles = state.particles.filter((particle) => {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 40 * dt;
    return particle.life > 0;
  });
}

function draw() {
  const level = levels[state.levelIndex];
  drawRoom(level);
  drawTreasure(level);
  if (!state.foundClue) drawClue(level.clue, level.color);
  if (state.solved) drawPortal(level.portal, level.color);
  state.traps.forEach(drawTrap);
  drawPlayer(state.player);
  drawParticles();
  drawDanger();
  if (state.phase === "won") drawBroomFlight();
}

function drawRoom(level) {
  const gradient = ctx.createLinearGradient(0, 0, W, H);
  gradient.addColorStop(0, "#151923");
  gradient.addColorStop(0.5, "#24202a");
  gradient.addColorStop(1, "#10141d");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += TILE) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += TILE) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  drawCastleWindows();
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(36, 70, W - 72, H - 110);
  ctx.strokeStyle = "rgba(232,191,88,0.35)";
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 70, W - 72, H - 110);

  ctx.fillStyle = "rgba(247,239,226,0.82)";
  ctx.font = "800 22px system-ui";
  ctx.fillText(level.name, 48, 54);
}

function drawCastleWindows() {
  for (let i = 0; i < 11; i += 1) {
    const x = 60 + i * 84;
    ctx.fillStyle = i % 3 === 0 ? "rgba(232,191,88,0.22)" : "rgba(104,169,255,0.12)";
    ctx.beginPath();
    ctx.roundRect(x, 90, 26, 62, 13);
    ctx.fill();
  }
}

function drawTreasure(level) {
  ctx.save();
  ctx.translate(472, 300);
  ctx.fillStyle = "rgba(232,191,88,0.1)";
  ctx.beginPath();
  ctx.arc(0, 0, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7c4d20";
  ctx.fillRect(-38, 8, 76, 34);
  ctx.fillStyle = "#a6692c";
  ctx.fillRect(-42, -10, 84, 24);
  ctx.fillStyle = level.color;
  ctx.fillRect(-6, -12, 12, 56);
  ctx.fillStyle = "#e8bf58";
  ctx.fillRect(-24, 2, 48, 8);
  ctx.restore();
}

function drawClue(clue, color) {
  const pulse = 1 + Math.sin(performance.now() / 160) * 0.12;
  ctx.save();
  ctx.translate(clue.x, clue.y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = color;
  star(0, 0, 24, 11, 7);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawPortal(portal, color) {
  const spin = performance.now() / 400;
  ctx.save();
  ctx.translate(portal.x, portal.y);
  ctx.rotate(spin);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 23, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(-spin * 1.7);
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 35, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawTrap(trap) {
  ctx.save();
  ctx.translate(trap.x, trap.y);
  if (trap.type === "spider") {
    ctx.strokeStyle = "#222";
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i += 1) {
      const side = i < 4 ? -1 : 1;
      const yy = -13 + (i % 4) * 8;
      ctx.beginPath();
      ctx.moveTo(side * 6, yy);
      ctx.lineTo(side * 25, yy - 10);
      ctx.stroke();
    }
    ctx.fillStyle = "#2f3035";
    ctx.beginPath();
    ctx.arc(0, 0, trap.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#cc3f3f";
    ctx.beginPath();
    ctx.arc(-7, -5, 3, 0, Math.PI * 2);
    ctx.arc(7, -5, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (trap.type === "book") {
    ctx.rotate(Math.sin(performance.now() / 180) * 0.3);
    ctx.fillStyle = "#7e2e2e";
    ctx.fillRect(-24, -18, 48, 36);
    ctx.fillStyle = "#f1dca1";
    ctx.fillRect(-18, -12, 36, 24);
    ctx.fillStyle = "#111";
    ctx.fillRect(-2, -14, 4, 28);
  } else {
    ctx.fillStyle = trap.type === "curse" ? "#6d111d" : "#1f222d";
    ctx.beginPath();
    ctx.arc(0, 0, trap.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = trap.type === "cauldron" ? "#49b783" : "#cc3f3f";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.beginPath();
    ctx.arc(-7, -8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(0, 21, 20, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2d64b3";
  ctx.beginPath();
  ctx.roundRect(-13, -4, 26, 30, 8);
  ctx.fill();
  ctx.fillStyle = "#f2c18c";
  ctx.beginPath();
  ctx.arc(0, -18, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#171717";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(13, -2);
  ctx.lineTo(32, -14);
  ctx.stroke();
  ctx.strokeStyle = "#e8bf58";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(31, -15);
  ctx.lineTo(42, -22);
  ctx.stroke();
  ctx.fillStyle = "#171717";
  ctx.fillRect(-10, -29, 20, 8);
  ctx.restore();
}

function drawParticles() {
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDanger() {
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(W - 22, 78, 10, H - 118);
  ctx.fillStyle = state.danger > 74 ? "#cc3f3f" : "#e8bf58";
  const h = ((H - 118) * state.danger) / 100;
  ctx.fillRect(W - 22, H - 40 - h, 10, h);

  const shadowX = W - 80 - state.danger * 5.5;
  ctx.fillStyle = "rgba(20, 0, 20, 0.34)";
  ctx.beginPath();
  ctx.arc(shadowX, 275, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(204, 63, 63, 0.75)";
  ctx.beginPath();
  ctx.arc(shadowX - 22, 250, 5, 0, Math.PI * 2);
  ctx.arc(shadowX + 22, 250, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawBroomFlight() {
  const t = state.winFlight;
  const x = -120 + ((t * 250) % (W + 260));
  const y = 340 - Math.sin(t * 2.4) * 38;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.1);
  ctx.strokeStyle = "#8a5a2b";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-54, 8);
  ctx.lineTo(72, -8);
  ctx.stroke();
  ctx.fillStyle = "#c99748";
  ctx.beginPath();
  ctx.ellipse(86, -10, 24, 9, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#111";
  ctx.fillRect(-18, -38, 36, 22);
  ctx.fillStyle = "#f2c18c";
  ctx.beginPath();
  ctx.arc(4, -48, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e8bf58";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-5, -50);
  ctx.lineTo(1, -57);
  ctx.lineTo(6, -50);
  ctx.stroke();
  ctx.restore();
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 50 + Math.random() * 150;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.45 + Math.random() * 0.55,
      size: 2 + Math.random() * 4,
      color,
    });
  }
}

function star(x, y, outer, inner, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI * i) / points - Math.PI / 2;
    const sx = x + Math.cos(angle) * radius;
    const sy = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function playTone(frequency, duration, type) {
  if (!audioEnabled) return;
  audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.value = 0.04;
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
  oscillator.stop(audioContext.currentTime + duration);
}

function loop(now) {
  const dt = Math.min(0.04, (now - lastTime) / 1000 || 0);
  lastTime = now;
  update(dt);
  draw();
  animationId = requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  const isAnswering = document.activeElement === answerInput;
  if (isAnswering) return;
  keys.add(event.key.toLowerCase());
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
    event.preventDefault();
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

puzzleForm.addEventListener("submit", (event) => {
  event.preventDefault();
  solvePuzzle();
});

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", () => {
  resetGame();
  startGame();
});

soundToggle.addEventListener("click", () => {
  audioEnabled = !audioEnabled;
  soundToggle.textContent = audioEnabled ? "🔊" : "🔇";
});

resetGame();
animationId = requestAnimationFrame(loop);
