// ================== Selección de nodos ==================
const audio  = document.querySelector("audio");
const lyrics = document.querySelector("#lyrics");

// ================== Tus líneas con timestamps (s) ==================
const lyricsData = [
  { text: "When the night has come", time: 15 },
  { text: "And the land is dark", time:  20},
  { text: "And the moon is the only light we'll see", time: 23 },
  { text: "No, I won't be afraid", time: 31 },
  { text: "No, I won't be afraid", time: 35 },
  { text: "Just as long as you stand, stand by me", time: 39 },

  { text: "And darlin', darlin', stand by me", time: 45 },
  { text: "Oh, now, now, stand by me", time: 50 },
  { text: "Stand by me, stand by me", time: 59 },

  { text: "If the sky that we look upon", time: 63 },
  { text: "Should tumble and fall", time: 70 },
  { text: "And the mountain should crumble to the sea", time: 72 },

  { text: "I won't cry, I won't cry", time: 80 },
  { text: "No, I won't shed a tear", time: 82 },
  { text: "Just as long as you stand, stand by me", time: 87 },

  { text: "And darlin', darlin', stand by me", time: 94 },
  { text: "Oh, stand by me", time: 98 },
  { text: "Stand by me, stand by me", time: 104 },

  { text: "And darlin', darlin', stand by me", time: 143 },
  { text: "Oh, stand by me", time: 148 },
  { text: "Oh, Stand by me, stand by me, stand by me", time: 153 },
  { text: "Yeah, whenever you're in trouble, Won't you stand by me", time: 159 },
  { text: "stand by me", time: 163 },
];

// ================== Parámetros ==================
const EPS = 0.15;             // colchón anti-solape (s)
const FADE_PORTION = 0.18;    // 18% del tramo para fade (máx 0.6 s)
const CHORUS_HOLD = 1.0;      // **extra** en segundos para el coro
const CHORUS_FADE_PORTION = 0.12; // menos fade en coro (más tiempo pleno)

// Detecta si una línea es del coro (ajústalo si quieres ser más estricto)
function isChorus(lineText) {
  const t = lineText.toLowerCase();
  return t.includes("stand by me") || t.includes("darlin'");
}

// ================== Utilidades ==================
lyricsData.sort((a, b) => a.time - b.time);

function computeEndTimes(audioDuration = Infinity) {
  for (let i = 0; i < lyricsData.length; i++) {
    const cur = lyricsData[i];
    const next = lyricsData[i + 1];

    // Fin natural (hasta la siguiente línea menos EPS)
    let naturalEnd = Math.min((next ? next.time : audioDuration) - EPS, audioDuration);

    // Si es coro, intenta extender un poco
    if (isChorus(cur.text)) {
      naturalEnd = Math.min(naturalEnd + CHORUS_HOLD, (next ? next.time - EPS : audioDuration));
    }

    cur.end = naturalEnd;
    if (!isFinite(cur.end) || cur.end <= cur.time) cur.end = cur.time + 6; // fallback
  }
}
computeEndTimes();

let lastIndex = -1;

function findIndex(t) {
  // Devuelve índice cuyo rango [time, end) contiene t; o -1 si ninguno
  let lo = 0, hi = lyricsData.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const L = lyricsData[mid];
    if (t < L.time) hi = mid - 1;
    else if (t >= L.end) lo = mid + 1;
    else return mid;
  }
  return -1;
}

function setLine(i) {
  if (i === lastIndex) return;
  lastIndex = i;
  if (i === -1) {
    lyrics.textContent = "";
    lyrics.style.opacity = 0;
  } else {
    lyrics.textContent = lyricsData[i].text;
  }
}

function computeOpacity(t, L) {
  const dur = Math.max(0.001, L.end - L.time);
  // Usa menos fade en el coro para dar más tiempo “pleno”
  const portion = isChorus(L.text) ? CHORUS_FADE_PORTION : FADE_PORTION;
  const fade = Math.min(0.6, dur * portion);
  const into = t - L.time;
  const left = L.end - t;
  if (into < fade) return Math.max(0, Math.min(1, into / fade)); // fade in
  if (left < fade) return Math.max(0, Math.min(1, left / fade)); // fade out
  return 1; // pleno
}

function tick() {
  const t = audio.currentTime;
  const i = findIndex(t);
  setLine(i);
  if (i >= 0) lyrics.style.opacity = computeOpacity(t, lyricsData[i]);
  if (!audio.paused && !audio.ended) requestAnimationFrame(tick);
}

// ================== Eventos ==================
audio.addEventListener("play",  () => requestAnimationFrame(tick));
audio.addEventListener("seeked", () => requestAnimationFrame(tick));
audio.addEventListener("loadedmetadata", () => {
  if (isFinite(audio.duration) && audio.duration > 0) computeEndTimes(audio.duration);
});

// Título: ocultar al terminar (opción A)
function ocultarTitulo() {
  const titulo = document.querySelector(".titulo");
  if (!titulo) return;
  titulo.style.animation = "fadeOut 3s ease-in-out forwards";
  setTimeout(() => { titulo.style.display = "none"; }, 3000);
}
audio.addEventListener("ended", ocultarTitulo);

// // Título: por tiempo fijo (opción B)
// // setTimeout(ocultarTitulo, 216000);

// ================== (Opcional) Estilo mínimo por JS ==================
if (lyrics) {
  lyrics.style.transition = "opacity 0.25s ease";
  lyrics.style.opacity = "0";
}
