const canvas = document.getElementById("posterCanvas");
const ctx = canvas.getContext("2d");
const fileInput = document.getElementById("imageInput");
const dropZone = document.getElementById("dropZone");
const effectSelect = document.getElementById("effectSelect");
const intensityRange = document.getElementById("intensityRange");
const intensityValue = document.getElementById("intensityValue");
const titleInput = document.getElementById("titleInput");
const titleCounter = document.getElementById("titleCounter");
const titleColorInput = document.getElementById("titleColor");
const titleColorValue = document.getElementById("titleColorValue");
const titleSizeRange = document.getElementById("titleSizeRange");
const titleSizeValue = document.getElementById("titleSizeValue");
const titlePositionRange = document.getElementById("titlePositionRange");
const titlePositionValue = document.getElementById("titlePositionValue");
const maskTitle = document.getElementById("maskTitle");
const animateTitle = document.getElementById("animateTitle");
const showOriginal = document.getElementById("showOriginal");
const compareMode = document.getElementById("compareMode");
const exportFormat = document.getElementById("exportFormat");
const exportSize = document.getElementById("exportSize");
const exportBtn = document.getElementById("exportBtn");
const recordBtn = document.getElementById("recordBtn");
const shareBtn = document.getElementById("shareBtn");
const randomBtn = document.getElementById("randomBtn");
const variantBtn = document.getElementById("variantBtn");
const resetBtn = document.getElementById("resetBtn");
const statusText = document.getElementById("statusText");
const imageInfo = document.getElementById("imageInfo");
const paletteSwatches = document.getElementById("paletteSwatches");
const variantGrid = document.getElementById("variantGrid");
const canvasFrame = document.getElementById("canvasFrame");
const revealOverlay = document.getElementById("revealOverlay");
const recordSpinner = document.getElementById("recordSpinner");
const recordTimer = document.getElementById("recordTimer");
const toastHost = document.getElementById("toastHost");
const presetButtons = document.querySelectorAll("[data-preset]");

const sourceCanvas = document.createElement("canvas");
const sourceCtx = sourceCanvas.getContext("2d");
sourceCanvas.width = canvas.width;
sourceCanvas.height = canvas.height;

const scratchCanvas = document.createElement("canvas");
const scratchCtx = scratchCanvas.getContext("2d");

const titleCanvas = document.createElement("canvas");
const titleCtx = titleCanvas.getContext("2d");
titleCanvas.width = canvas.width;
titleCanvas.height = canvas.height;

const maskCanvas = document.createElement("canvas");
const maskCtx = maskCanvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;
const particles = [];
const imageParticles = [];
const titleParticles = [];
const effectIds = [
  "neon", "glitch", "scanlines", "particles", "zoom", "duotone",
  "hologram", "pixel", "thermal", "edge", "imageparticles",
  "ascii", "halftone", "crtvhs"
];
const effectKeyMap = {
  "1": "neon", "2": "glitch", "3": "scanlines", "4": "particles",
  "5": "zoom", "6": "duotone", "7": "hologram", "8": "pixel",
  "9": "thermal", "0": "edge", "-": "imageparticles"
};
const titleIdeas = ["NEON CITY", "NIGHT RUNNER", "SIGNAL LOST", "CYBER DREAM", "AFTERGLOW", "LASER MODE"];
const accentColors = ["#f7fbff", "#24f6ff", "#ff2bd6", "#d7ff4f", "#ffb84f", "#ffffff"];
const defaultPalette = ["#24f6ff", "#ff2bd6", "#d7ff4f", "#ffb84f", "#f7fbff", "#7c5cff"];
const BRAND_YEAR = "2026";
const ASCII_CHARS = "@%#*+=-:. ";
const presets = {
  cyberpunk: { effect: "glitch", intensity: "78", title: "NEON CITY", color: "#f7fbff", size: "108", position: "16" },
  retro: { effect: "duotone", intensity: "58", title: "RETRO WAVE", color: "#ffb84f", size: "96", position: "20" },
  hologram: { effect: "hologram", intensity: "72", title: "SIGNAL LOST", color: "#24f6ff", size: "92", position: "18" },
  thermal: { effect: "thermal", intensity: "66", title: "HEAT MAP", color: "#d7ff4f", size: "100", position: "16" }
};

let uploadedImage = null;
let objectUrl = null;
let animationId = null;
let compareSplit = 0.5;
let isDraggingCompare = false;
let isRecording = false;
let revealTimeout = null;
let lastExportBlob = null;
let isPaused = false;
let recordCountdownId = null;

const maskCache = { width: 0, height: 0, top: 0, key: "", dirty: true };

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "neznáma veľkosť";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function componentToHex(value) {
  return value.toString(16).padStart(2, "0");
}

function rgbToHex(r, g, b) {
  return `#${componentToHex(r)}${componentToHex(g)}${componentToHex(b)}`;
}

function showToast(message, variant = "info", duration = 2600) {
  const toast = document.createElement("div");
  toast.className = `toast toast-${variant}`;
  toast.textContent = message;
  toastHost.append(toast);
  requestAnimationFrame(() => toast.classList.add("is-visible"));
  setTimeout(() => {
    toast.classList.remove("is-visible");
    setTimeout(() => toast.remove(), 260);
  }, duration);
}

function invalidateMaskCache() {
  maskCache.dirty = true;
  maskCache.key = "";
}

function updateTitleCounter() {
  titleCounter.textContent = `${titleInput.value.length}/${titleInput.maxLength}`;
}

function renderPaletteSwatches(colors) {
  paletteSwatches.innerHTML = "";
  colors.slice(0, 6).forEach((color) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "swatch-btn";
    button.style.setProperty("--swatch", color);
    button.setAttribute("aria-label", `Použiť farbu ${color}`);
    button.addEventListener("click", () => {
      titleColorInput.value = color;
      updateControlOutputs();
      updateStatusText(`Farba nadpisu: ${color.toUpperCase()}`);
    });
    paletteSwatches.append(button);
  });
}

function extractPaletteFromImage(img) {
  const sampleSize = 80;
  scratchCanvas.width = sampleSize;
  scratchCanvas.height = sampleSize;
  scratchCtx.clearRect(0, 0, sampleSize, sampleSize);

  const rect = fitImageCover(img, sampleSize, sampleSize);
  try {
    scratchCtx.drawImage(img, rect.x, rect.y, rect.width, rect.height);
  } catch (err) {
    return defaultPalette;
  }

  let data;
  try {
    data = scratchCtx.getImageData(0, 0, sampleSize, sampleSize).data;
  } catch (err) {
    return defaultPalette;
  }
  const buckets = new Map();

  for (let i = 0; i < data.length; i += 16) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    const brightness = (r + g + b) / 3;
    const saturation = Math.max(r, g, b) - Math.min(r, g, b);

    if (a < 160 || brightness < 28 || brightness > 242 || saturation < 22) continue;

    const qr = Math.round(r / 32) * 32;
    const qg = Math.round(g / 32) * 32;
    const qb = Math.round(b / 32) * 32;
    const key = `${qr},${qg},${qb}`;
    const bucket = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
    bucket.count += 1;
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    buckets.set(key, bucket);
  }

  const colors = Array.from(buckets.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map((bucket) => rgbToHex(
      Math.round(bucket.r / bucket.count),
      Math.round(bucket.g / bucket.count),
      Math.round(bucket.b / bucket.count)
    ));

  return colors.length ? colors : defaultPalette;
}

function updateControlOutputs() {
  intensityValue.textContent = `${intensityRange.value}%`;
  titleSizeValue.textContent = `${titleSizeRange.value}px`;
  titlePositionValue.textContent = `${titlePositionRange.value}%`;
  titleColorValue.textContent = titleColorInput.value.toUpperCase();
  updateTitleCounter();
}

function updateStatusText(message) {
  if (message) {
    statusText.textContent = message;
    return;
  }
  if (showOriginal.checked) {
    statusText.textContent = "Zobrazený pôvodný obrázok bez efektov";
  } else if (compareMode.checked) {
    statusText.textContent = "Ťahaj deliacu čiaru priamo cez plagát";
  } else {
    statusText.textContent = "Efekty sa aplikujú v reálnom čase";
  }
}

function applyPreset(name) {
  const preset = presets[name];
  if (!preset) return;

  effectSelect.value = preset.effect;
  intensityRange.value = preset.intensity;
  titleInput.value = preset.title;
  titleColorInput.value = preset.color;
  titleSizeRange.value = preset.size;
  titlePositionRange.value = preset.position;
  showOriginal.checked = false;
  compareMode.checked = false;
  canvasFrame.classList.remove("is-comparing");
  invalidateTitleParticles();
  invalidateMaskCache();
  updateControlOutputs();
  updateStatusText(`Preset ${preset.title} je aktívny`);
}

function randomizeLook() {
  effectSelect.value = pickRandom(effectIds);
  intensityRange.value = Math.round(randomBetween(42, 92)).toString();
  titleInput.value = pickRandom(titleIdeas);
  titleColorInput.value = pickRandom(accentColors);
  titleSizeRange.value = Math.round(randomBetween(78, 118)).toString();
  titlePositionRange.value = Math.round(randomBetween(14, 28)).toString();
  showOriginal.checked = false;
  compareMode.checked = false;
  canvasFrame.classList.remove("is-comparing");
  invalidateTitleParticles();
  invalidateMaskCache();
  updateControlOutputs();
  updateStatusText("Náhodný efekt je pripravený");
}

function triggerReveal() {
  clearTimeout(revealTimeout);
  canvasFrame.classList.remove("is-revealing");
  void revealOverlay.offsetHeight;
  canvasFrame.classList.add("is-revealing");
  revealTimeout = window.setTimeout(() => {
    canvasFrame.classList.remove("is-revealing");
  }, 950);
}

function updateComparePosition(clientX) {
  const rect = canvas.getBoundingClientRect();
  compareSplit = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  canvasFrame.style.setProperty("--compare-pos", `${compareSplit * 100}%`);
}

function setCompareMode(enabled) {
  compareMode.checked = enabled;
  canvasFrame.classList.toggle("is-comparing", enabled);
  if (enabled) {
    showOriginal.checked = false;
  }
  updateStatusText();
}

function initParticles() {
  particles.length = 0;
  for (let i = 0; i < 130; i += 1) {
    particles.push({
      x: Math.random() * W,
      y: Math.random() * H,
      length: randomBetween(18, 70),
      speed: randomBetween(2.2, 8.5),
      size: randomBetween(1.4, 3.6),
      hue: Math.random() > 0.5 ? 186 : 315,
      drift: randomBetween(-0.45, 0.45)
    });
  }
}

function buildImageParticles() {
  drawSourceFrame(0, 1);

  const sampleWidth = 135;
  const sampleHeight = Math.round(sampleWidth * (H / W));
  scratchCanvas.width = sampleWidth;
  scratchCanvas.height = sampleHeight;
  scratchCtx.clearRect(0, 0, sampleWidth, sampleHeight);
  scratchCtx.drawImage(sourceCanvas, 0, 0, sampleWidth, sampleHeight);

  const data = scratchCtx.getImageData(0, 0, sampleWidth, sampleHeight).data;
  const candidates = [];

  for (let y = 0; y < sampleHeight; y += 2) {
    for (let x = 0; x < sampleWidth; x += 2) {
      const index = (y * sampleWidth + x) * 4;
      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];
      const brightness = r * 0.299 + g * 0.587 + b * 0.114;
      const saturation = Math.max(r, g, b) - Math.min(r, g, b);

      if (brightness > 78 || saturation > 44) {
        candidates.push({ x, y, r, g, b, brightness });
      }
    }
  }

  imageParticles.length = 0;
  if (!candidates.length) {
    candidates.push({
      x: sampleWidth / 2,
      y: sampleHeight / 2,
      r: 36,
      g: 246,
      b: 255,
      brightness: 180
    });
  }
  const total = Math.min(420, candidates.length);
  for (let i = 0; i < total; i += 1) {
    const candidate = candidates[Math.floor(Math.random() * candidates.length)];
    imageParticles.push({
      x: (candidate.x / sampleWidth) * W,
      y: (candidate.y / sampleHeight) * H,
      r: candidate.r,
      g: candidate.g,
      b: candidate.b,
      brightness: candidate.brightness,
      radius: randomBetween(1.2, 4.4),
      phase: Math.random() * Math.PI * 2,
      speed: randomBetween(0.0012, 0.0042),
      orbit: randomBetween(8, 48)
    });
  }
}

function invalidateTitleParticles() {
  titleParticles.length = 0;
}

function buildTitleParticles(text, size, y, color) {
  const probeCanvas = document.createElement("canvas");
  const probeCtx = probeCanvas.getContext("2d");
  probeCanvas.width = W;
  probeCanvas.height = Math.max(64, Math.ceil(size * 1.6));
  probeCtx.fillStyle = "#ffffff";
  probeCtx.textAlign = "center";
  probeCtx.textBaseline = "middle";
  probeCtx.font = `900 ${size}px Arial Black, Impact, sans-serif`;
  probeCtx.fillText(text, W / 2, probeCanvas.height / 2);

  const data = probeCtx.getImageData(0, 0, W, probeCanvas.height).data;
  titleParticles.length = 0;
  const step = 4;
  for (let py = 0; py < probeCanvas.height; py += step) {
    for (let px = 0; px < W; px += step) {
      const idx = (py * W + px) * 4;
      if (data[idx + 3] > 128) {
        titleParticles.push({
          ox: px,
          oy: y - probeCanvas.height / 2 + py,
          phase: Math.random() * Math.PI * 2,
          speed: randomBetween(0.001, 0.004),
          orbit: randomBetween(2, 14),
          color
        });
      }
    }
  }
}

function fitImageCover(img, width, height, scale = 1, offsetX = 0, offsetY = 0) {
  const ratio = Math.max(width / img.width, height / img.height) * scale;
  const drawWidth = img.width * ratio;
  const drawHeight = img.height * ratio;
  return {
    x: (width - drawWidth) / 2 + offsetX,
    y: (height - drawHeight) / 2 + offsetY,
    width: drawWidth,
    height: drawHeight
  };
}

function drawDemoPoster(target, time, zoom = 1) {
  target.save();
  target.clearRect(0, 0, W, H);
  target.fillStyle = "#070a12";
  target.fillRect(0, 0, W, H);

  const sky = target.createLinearGradient(0, 0, W, H);
  sky.addColorStop(0, "#10142f");
  sky.addColorStop(0.38, "#251032");
  sky.addColorStop(0.68, "#081425");
  sky.addColorStop(1, "#05070d");
  target.fillStyle = sky;
  target.fillRect(0, 0, W, H);

  target.translate(W / 2, H / 2);
  target.scale(zoom, zoom);
  target.translate(-W / 2, -H / 2);

  for (let i = 0; i < 13; i += 1) {
    const x = (i - 1) * 96 + Math.sin(time * 0.0004 + i) * 10;
    const top = H * randomless(i, 0.34, 0.62);
    const width = 54 + (i % 4) * 20;
    const height = H - top;
    const building = target.createLinearGradient(0, top, 0, H);
    building.addColorStop(0, i % 2 ? "#172042" : "#201633");
    building.addColorStop(1, "#080a13");
    target.fillStyle = building;
    target.fillRect(x, top, width, height);

    target.fillStyle = i % 3 === 0 ? "#24f6ff" : i % 3 === 1 ? "#ff2bd6" : "#d7ff4f";
    for (let y = top + 34; y < H - 30; y += 66) {
      if ((Math.floor(y + i * 11) % 5) !== 0) {
        target.globalAlpha = 0.72;
        target.fillRect(x + 12, y, width - 24, 5);
      }
    }
    target.globalAlpha = 1;
  }

  const road = target.createLinearGradient(0, H * 0.64, 0, H);
  road.addColorStop(0, "rgba(4, 6, 16, 0.1)");
  road.addColorStop(1, "#03050a");
  target.fillStyle = road;
  target.beginPath();
  target.moveTo(W * 0.32, H);
  target.lineTo(W * 0.47, H * 0.62);
  target.lineTo(W * 0.53, H * 0.62);
  target.lineTo(W * 0.72, H);
  target.closePath();
  target.fill();

  target.strokeStyle = "rgba(36, 246, 255, 0.55)";
  target.lineWidth = 5;
  for (let i = 0; i < 12; i += 1) {
    const y = H * 0.65 + i * 62 + (time * 0.06) % 62;
    target.beginPath();
    target.moveTo(W * 0.49 - i * 12, y);
    target.lineTo(W * 0.51 + i * 12, y);
    target.stroke();
  }

  target.restore();

  const flare = target.createRadialGradient(W * 0.5, H * 0.43, 20, W * 0.5, H * 0.43, W * 0.55);
  flare.addColorStop(0, "rgba(36, 246, 255, 0.22)");
  flare.addColorStop(0.4, "rgba(255, 43, 214, 0.16)");
  flare.addColorStop(1, "rgba(0, 0, 0, 0)");
  target.fillStyle = flare;
  target.fillRect(0, 0, W, H);

  target.fillStyle = "rgba(255, 255, 255, 0.72)";
  target.font = "700 28px Inter, Arial, sans-serif";
  target.textAlign = "center";
  target.fillText("DEMO INPUT - nahraj vlastný plagát", W / 2, H - 72);
}

function randomless(seed, min, max) {
  const x = Math.sin(seed * 999) * 10000;
  return min + (x - Math.floor(x)) * (max - min);
}

function drawUploadedImage(target, time, zoom = 1) {
  target.save();
  target.clearRect(0, 0, W, H);
  target.fillStyle = "#05070c";
  target.fillRect(0, 0, W, H);
  target.filter = "contrast(1.06) saturate(1.18)";
  const cameraX = Math.sin(time * 0.00035) * 18 * (zoom - 1);
  const cameraY = Math.cos(time * 0.0003) * 12 * (zoom - 1);
  const rect = fitImageCover(uploadedImage, W, H, zoom, cameraX, cameraY);
  target.drawImage(uploadedImage, rect.x, rect.y, rect.width, rect.height);
  target.filter = "none";
  target.restore();
}

function drawSourceFrame(time, zoom = 1) {
  if (uploadedImage) {
    drawUploadedImage(sourceCtx, time, zoom);
  } else {
    drawDemoPoster(sourceCtx, time, zoom);
  }
}

function addVignette(target, strength = 0.55) {
  const gradient = target.createRadialGradient(W / 2, H / 2, W * 0.08, W / 2, H / 2, W * 0.7);
  gradient.addColorStop(0, "rgba(0, 0, 0, 0)");
  gradient.addColorStop(0.65, `rgba(0, 0, 0, ${strength * 0.22})`);
  gradient.addColorStop(1, `rgba(0, 0, 0, ${strength})`);
  target.fillStyle = gradient;
  target.fillRect(0, 0, W, H);
}

function rebuildTitleMask(top, height) {
  let sourceData;
  try {
    sourceData = sourceCtx.getImageData(0, top, W, height);
  } catch (err) {
    return;
  }
  const maskData = maskCtx.createImageData(W, height);

  for (let i = 0; i < sourceData.data.length; i += 4) {
    const r = sourceData.data[i];
    const g = sourceData.data[i + 1];
    const b = sourceData.data[i + 2];
    const brightness = r * 0.299 + g * 0.587 + b * 0.114;
    const alpha = Math.max(0, Math.min(210, (brightness - 118) * 2.2));
    maskData.data[i] = 255;
    maskData.data[i + 1] = 255;
    maskData.data[i + 2] = 255;
    maskData.data[i + 3] = alpha;
  }

  maskCanvas.width = W;
  maskCanvas.height = height;
  maskCtx.putImageData(maskData, 0, 0);
  maskCache.width = W;
  maskCache.height = height;
  maskCache.top = top;
  maskCache.dirty = false;
}

function addPosterTitle(target, time) {
  const text = (titleInput.value.trim() || "CYBERPOSTER FX").toUpperCase();
  const pulse = 0.5 + Math.sin(time * 0.004) * 0.5;
  const maxWidth = W - 110;
  const titleColor = titleColorInput.value || "#f7fbff";
  let size = Number(titleSizeRange.value);
  const y = H * (Number(titlePositionRange.value) / 100);

  if (animateTitle.checked) {
    titleCtx.clearRect(0, 0, W, H);
    titleCtx.save();
    titleCtx.font = `900 ${size}px Arial Black, Impact, sans-serif`;
    while (titleCtx.measureText(text).width > maxWidth && size > 42) {
      size -= 4;
      titleCtx.font = `900 ${size}px Arial Black, Impact, sans-serif`;
    }
    titleCtx.restore();
    drawAnimatedTitle(target, text, size, y, titleColor, time, pulse);
    return;
  }

  titleCtx.save();
  titleCtx.clearRect(0, 0, W, H);
  titleCtx.textAlign = "center";
  titleCtx.textBaseline = "middle";
  titleCtx.font = `900 ${size}px Arial Black, Impact, sans-serif`;

  while (titleCtx.measureText(text).width > maxWidth && size > 42) {
    size -= 4;
    titleCtx.font = `900 ${size}px Arial Black, Impact, sans-serif`;
  }

  titleCtx.globalAlpha = 0.72;
  titleCtx.fillStyle = "rgba(0, 0, 0, 0.42)";
  titleCtx.fillRect(0, y - size * 0.78, W, size * 1.58);
  titleCtx.globalAlpha = 1;

  titleCtx.lineWidth = Math.max(3, size * 0.045);
  titleCtx.strokeStyle = `rgba(255, 43, 214, ${0.75 + pulse * 0.2})`;
  titleCtx.shadowColor = "rgba(255, 43, 214, 0.9)";
  titleCtx.shadowBlur = 24 + pulse * 18;
  titleCtx.strokeText(text, W / 2 + 4, y + 4);

  titleCtx.fillStyle = titleColor;
  titleCtx.shadowColor = "rgba(36, 246, 255, 0.95)";
  titleCtx.shadowBlur = 16 + pulse * 18;
  titleCtx.fillText(text, W / 2, y);

  titleCtx.shadowBlur = 0;
  titleCtx.globalAlpha = 0.92;
  titleCtx.fillStyle = titleColor;
  titleCtx.fillRect(80, y + size * 0.72, W - 160, 5);
  titleCtx.fillStyle = "#d7ff4f";
  titleCtx.fillRect(W * 0.38, y + size * 0.86, W * 0.24, 5);

  if (maskTitle.checked) {
    const top = Math.max(0, Math.floor(y - size));
    const height = Math.min(H - top, Math.ceil(size * 2.2));
    const key = `${top}|${height}|${uploadedImage ? "u" : "d"}`;

    if (maskCache.dirty || maskCache.key !== key) {
      rebuildTitleMask(top, height);
      maskCache.key = key;
    }

    titleCtx.globalCompositeOperation = "destination-out";
    titleCtx.globalAlpha = 0.92;
    titleCtx.drawImage(maskCanvas, 0, top);
    titleCtx.globalCompositeOperation = "source-over";
  }

  titleCtx.restore();
  target.drawImage(titleCanvas, 0, 0);
}

function drawAnimatedTitle(target, text, size, y, color, time, pulse) {
  const key = `${text}|${size}|${y.toFixed(1)}|${color}`;
  if (titleParticles.length === 0 || titleParticles._key !== key) {
    buildTitleParticles(text, size, y, color);
    titleParticles._key = key;
  }

  target.save();
  target.fillStyle = "rgba(0, 0, 0, 0.42)";
  target.fillRect(0, y - size * 0.78, W, size * 1.58);

  target.globalCompositeOperation = "lighter";
  for (let i = 0; i < titleParticles.length; i += 1) {
    const p = titleParticles[i];
    const drift = Math.sin(time * p.speed + p.phase) * p.orbit;
    const px = p.ox + drift;
    const py = p.oy + Math.cos(time * p.speed * 1.3 + p.phase) * p.orbit * 0.5;
    target.fillStyle = `rgba(255, 43, 214, ${0.18 + pulse * 0.22})`;
    target.fillRect(px - 1, py - 1, 4, 4);
    target.fillStyle = color;
    target.fillRect(px, py, 3, 3);
  }
  target.globalCompositeOperation = "source-over";

  target.fillStyle = color;
  target.fillRect(80, y + size * 0.72, W - 160, 5);
  target.fillStyle = "#d7ff4f";
  target.fillRect(W * 0.38, y + size * 0.86, W * 0.24, 5);
  target.restore();
}

function drawFrameChrome(target, time) {
  target.save();
  target.strokeStyle = "rgba(36, 246, 255, 0.72)";
  target.lineWidth = 5;
  target.strokeRect(28, 28, W - 56, H - 56);

  target.strokeStyle = "rgba(255, 43, 214, 0.72)";
  target.lineWidth = 2;
  target.strokeRect(44 + Math.sin(time * 0.002) * 5, 44, W - 88, H - 88);

  target.fillStyle = "rgba(7, 10, 18, 0.62)";
  target.fillRect(54, H - 122, W - 108, 58);
  target.fillStyle = "rgba(215, 255, 79, 0.95)";
  target.font = "700 22px Inter, Arial, sans-serif";
  target.textAlign = "left";
  target.fillText("LIVE CANVAS OUTPUT", 78, H - 86);
  target.fillStyle = "rgba(238, 247, 255, 0.78)";
  target.textAlign = "right";
  target.fillText(BRAND_YEAR, W - 78, H - 86);
  target.restore();
}

function neonPulse(target, time, intensity) {
  const pulse = 0.5 + Math.sin(time * 0.004) * 0.5;
  target.save();
  target.filter = `brightness(${1 + intensity * 0.32 * pulse}) saturate(${1 + intensity * 0.9}) contrast(${1 + intensity * 0.18})`;
  target.shadowColor = "rgba(36, 246, 255, 0.85)";
  target.shadowBlur = 24 + intensity * 55 * pulse;
  target.drawImage(sourceCanvas, 0, 0);
  target.filter = "none";
  target.globalCompositeOperation = "screen";
  target.globalAlpha = 0.16 + intensity * 0.32 * pulse;
  target.drawImage(sourceCanvas, -10 * intensity, 0);
  target.drawImage(sourceCanvas, 10 * intensity, 0);
  target.globalCompositeOperation = "source-over";

  const glow = target.createRadialGradient(W * 0.5, H * 0.52, 10, W * 0.5, H * 0.52, W * 0.75);
  glow.addColorStop(0, `rgba(36, 246, 255, ${0.03 + intensity * 0.18 * pulse})`);
  glow.addColorStop(0.42, `rgba(255, 43, 214, ${0.02 + intensity * 0.12})`);
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  target.fillStyle = glow;
  target.fillRect(0, 0, W, H);
  target.restore();
}

function glitch(target, time, intensity) {
  target.save();
  target.drawImage(sourceCanvas, 0, 0);

  const sliceCount = Math.floor(8 + intensity * 26);
  for (let i = 0; i < sliceCount; i += 1) {
    const y = Math.random() * H;
    const sliceHeight = randomBetween(8, 42 + intensity * 56);
    const offset = randomBetween(-95, 95) * intensity;
    target.globalAlpha = 0.58 + intensity * 0.28;
    target.drawImage(sourceCanvas, 0, y, W, sliceHeight, offset, y, W, sliceHeight);
  }

  const channelShift = 8 + intensity * 34;
  target.globalCompositeOperation = "screen";
  target.globalAlpha = 0.22 + intensity * 0.24;
  target.filter = "sepia(1) saturate(8) hue-rotate(135deg)";
  target.drawImage(sourceCanvas, -channelShift, 0);
  target.filter = "sepia(1) saturate(8) hue-rotate(285deg)";
  target.drawImage(sourceCanvas, channelShift, 0);
  target.filter = "none";
  target.globalCompositeOperation = "source-over";

  target.globalAlpha = 0.08 + intensity * 0.18;
  target.fillStyle = "#ffffff";
  for (let i = 0; i < 36 * intensity; i += 1) {
    target.fillRect(Math.random() * W, Math.random() * H, randomBetween(20, 180), randomBetween(1, 4));
  }
  target.restore();
}

function cyberpunkScanlines(target, time, intensity) {
  target.save();
  target.filter = `brightness(${0.82 + intensity * 0.14}) contrast(${1.08 + intensity * 0.24}) saturate(${1.15 + intensity * 0.62})`;
  target.drawImage(sourceCanvas, 0, 0);
  target.filter = "none";

  target.fillStyle = `rgba(0, 0, 0, ${0.18 + intensity * 0.22})`;
  target.fillRect(0, 0, W, H);

  const offset = (time * (0.045 + intensity * 0.12)) % 14;
  for (let y = -14; y < H; y += 7) {
    const alpha = y % 14 === 0 ? 0.11 + intensity * 0.22 : 0.04 + intensity * 0.08;
    target.fillStyle = `rgba(36, 246, 255, ${alpha})`;
    target.fillRect(0, y + offset, W, 1.5);
  }

  target.globalCompositeOperation = "screen";
  target.fillStyle = `rgba(255, 43, 214, ${0.05 + intensity * 0.09})`;
  target.fillRect(0, (time * 0.18) % H, W, 24 + intensity * 46);
  target.globalCompositeOperation = "source-over";
  target.restore();
}

function particleRain(target, time, intensity) {
  target.save();
  target.filter = `brightness(${0.82 + intensity * 0.18}) saturate(${1.15 + intensity * 0.48})`;
  target.drawImage(sourceCanvas, 0, 0);
  target.filter = "none";

  target.globalCompositeOperation = "screen";
  target.lineCap = "round";
  const alpha = 0.32 + intensity * 0.58;
  particles.forEach((particle) => {
    const speed = particle.speed * (0.42 + intensity * 1.75);
    particle.y += speed;
    particle.x += particle.drift * (1 + intensity * 2);

    if (particle.y - particle.length > H) {
      particle.y = -particle.length;
      particle.x = Math.random() * W;
    }
    if (particle.x < -20) particle.x = W + 20;
    if (particle.x > W + 20) particle.x = -20;

    target.strokeStyle = `hsla(${particle.hue}, 100%, 64%, ${alpha})`;
    target.lineWidth = particle.size + intensity * 2.4;
    target.beginPath();
    target.moveTo(particle.x, particle.y - particle.length);
    target.lineTo(particle.x + particle.drift * 18, particle.y);
    target.stroke();
  });
  target.globalCompositeOperation = "source-over";
  target.restore();
}

function particlesFromImage(target, time, intensity) {
  if (!imageParticles.length) {
    buildImageParticles();
  }

  target.save();
  target.filter = `brightness(${0.42 + intensity * 0.16}) saturate(${0.75 + intensity * 0.4}) blur(${0.4 + intensity * 1.2}px)`;
  target.drawImage(sourceCanvas, 0, 0);
  target.filter = "none";

  target.globalCompositeOperation = "screen";
  imageParticles.forEach((particle) => {
    const wave = Math.sin(time * particle.speed + particle.phase);
    const burst = intensity * particle.orbit;
    const x = particle.x + Math.cos(particle.phase + time * 0.0014) * burst + wave * 8;
    const y = particle.y + Math.sin(particle.phase + time * 0.0012) * burst;
    const alpha = 0.28 + intensity * 0.58 + (particle.brightness / 255) * 0.18;
    const radius = particle.radius + intensity * 3.4 + wave * 1.2;

    const glow = target.createRadialGradient(x, y, 0, x, y, radius * 6);
    glow.addColorStop(0, `rgba(${particle.r}, ${particle.g}, ${particle.b}, ${alpha})`);
    glow.addColorStop(0.45, `rgba(36, 246, 255, ${0.12 + intensity * 0.2})`);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    target.fillStyle = glow;
    target.beginPath();
    target.arc(x, y, radius * 6, 0, Math.PI * 2);
    target.fill();

    target.fillStyle = `rgba(${particle.r}, ${particle.g}, ${particle.b}, ${Math.min(1, alpha + 0.2)})`;
    target.beginPath();
    target.arc(x, y, Math.max(1.2, radius), 0, Math.PI * 2);
    target.fill();
  });

  target.globalAlpha = 0.18 + intensity * 0.26;
  target.strokeStyle = "#24f6ff";
  target.lineWidth = 1.2 + intensity * 1.8;
  for (let i = 0; i < imageParticles.length; i += 18) {
    const first = imageParticles[i];
    const second = imageParticles[(i + 11) % imageParticles.length];
    target.beginPath();
    target.moveTo(first.x, first.y);
    target.lineTo(second.x, second.y);
    target.stroke();
  }
  target.restore();
}

function cinematicZoom(target, time, intensity) {
  const zoom = 1 + (0.035 + intensity * 0.09) * (0.5 + Math.sin(time * 0.0009) * 0.5);
  drawSourceFrame(time, zoom);

  target.save();
  target.filter = `contrast(${1.05 + intensity * 0.18}) saturate(${1.1 + intensity * 0.34})`;
  target.drawImage(sourceCanvas, 0, 0);
  target.filter = "none";
  target.fillStyle = "rgba(0, 0, 0, 0.88)";
  const barHeight = 72 + intensity * 64;
  target.fillRect(0, 0, W, barHeight);
  target.fillRect(0, H - barHeight, W, barHeight);
  target.globalCompositeOperation = "screen";
  target.fillStyle = `rgba(255, 184, 79, ${0.04 + intensity * 0.08})`;
  target.fillRect(0, H * 0.58 + Math.sin(time * 0.001) * 28, W, 90);
  target.globalCompositeOperation = "source-over";
  target.restore();
}

function duotonePop(target, time, intensity) {
  const pulse = 0.5 + Math.sin(time * 0.0035) * 0.5;

  target.save();
  target.filter = `grayscale(${0.38 + intensity * 0.42}) contrast(${1.05 + intensity * 0.34}) brightness(${0.92 + pulse * intensity * 0.12})`;
  target.drawImage(sourceCanvas, 0, 0);
  target.filter = "none";

  const gradient = target.createLinearGradient(0, 0, W, H);
  gradient.addColorStop(0, "#24f6ff");
  gradient.addColorStop(0.5, "#ff2bd6");
  gradient.addColorStop(1, "#d7ff4f");
  target.globalCompositeOperation = "overlay";
  target.globalAlpha = 0.28 + intensity * 0.38;
  target.fillStyle = gradient;
  target.fillRect(0, 0, W, H);

  target.globalCompositeOperation = "screen";
  target.globalAlpha = 0.12 + intensity * 0.26;
  target.filter = "saturate(2.8) hue-rotate(70deg)";
  target.drawImage(sourceCanvas, -14 * intensity, 0);
  target.filter = "saturate(2.8) hue-rotate(255deg)";
  target.drawImage(sourceCanvas, 14 * intensity, 0);
  target.restore();
}

function hologramDrift(target, time, intensity) {
  target.save();
  target.filter = `brightness(${0.82 + intensity * 0.18}) contrast(${1.05 + intensity * 0.22}) saturate(${0.8 + intensity * 0.75})`;
  target.drawImage(sourceCanvas, 0, 0);
  target.filter = "none";

  const sliceHeight = 12;
  const gap = 24;
  target.globalCompositeOperation = "screen";
  for (let y = 0; y < H; y += gap) {
    const offset = Math.sin(time * 0.004 + y * 0.025) * (5 + intensity * 30);
    target.globalAlpha = 0.15 + intensity * 0.32;
    target.drawImage(sourceCanvas, 0, y, W, sliceHeight, offset, y, W, sliceHeight);
  }

  target.globalAlpha = 0.2 + intensity * 0.2;
  for (let y = 0; y < H; y += 9) {
    target.fillStyle = y % 18 === 0 ? "#24f6ff" : "#ffffff";
    target.fillRect(0, y + (time * 0.06) % 9, W, 1);
  }

  const bandY = (time * (0.18 + intensity * 0.36)) % H;
  const band = target.createLinearGradient(0, bandY - 70, 0, bandY + 70);
  band.addColorStop(0, "rgba(36, 246, 255, 0)");
  band.addColorStop(0.5, `rgba(36, 246, 255, ${0.12 + intensity * 0.24})`);
  band.addColorStop(1, "rgba(36, 246, 255, 0)");
  target.fillStyle = band;
  target.fillRect(0, bandY - 70, W, 140);
  target.restore();
}

function pixelMosaic(target, time, intensity) {
  const blockSize = Math.round(8 + intensity * 34);
  const smallWidth = Math.max(1, Math.ceil(W / blockSize));
  const smallHeight = Math.max(1, Math.ceil(H / blockSize));

  scratchCanvas.width = smallWidth;
  scratchCanvas.height = smallHeight;
  scratchCtx.imageSmoothingEnabled = true;
  scratchCtx.clearRect(0, 0, smallWidth, smallHeight);
  scratchCtx.drawImage(sourceCanvas, 0, 0, smallWidth, smallHeight);

  target.save();
  target.imageSmoothingEnabled = false;
  target.drawImage(scratchCanvas, 0, 0, smallWidth, smallHeight, 0, 0, W, H);
  target.imageSmoothingEnabled = true;

  target.globalCompositeOperation = "screen";
  target.globalAlpha = 0.12 + intensity * 0.28;
  target.fillStyle = "#24f6ff";
  for (let x = ((time * 0.04) % blockSize) - blockSize; x < W; x += blockSize) {
    target.fillRect(x, 0, 1, H);
  }
  target.fillStyle = "#ff2bd6";
  for (let y = ((time * 0.03) % blockSize) - blockSize; y < H; y += blockSize) {
    target.fillRect(0, y, W, 1);
  }
  target.restore();
}

function thermalVision(target, time, intensity) {
  target.save();
  target.filter = `grayscale(1) contrast(${1.28 + intensity * 0.45}) brightness(${0.9 + intensity * 0.14})`;
  target.drawImage(sourceCanvas, 0, 0);
  target.filter = "none";

  const heat = target.createLinearGradient(0, H, W, 0);
  heat.addColorStop(0, "#160025");
  heat.addColorStop(0.24, "#222dff");
  heat.addColorStop(0.48, "#24f6ff");
  heat.addColorStop(0.68, "#d7ff4f");
  heat.addColorStop(0.86, "#ff8c2b");
  heat.addColorStop(1, "#fff7d6");
  target.globalCompositeOperation = "color";
  target.globalAlpha = 0.74 + intensity * 0.2;
  target.fillStyle = heat;
  target.fillRect(0, 0, W, H);

  target.globalCompositeOperation = "screen";
  target.globalAlpha = 0.06 + intensity * 0.18;
  for (let i = 0; i < 9; i += 1) {
    const y = (time * (0.05 + intensity * 0.07) + i * 176) % (H + 160) - 80;
    const wave = target.createLinearGradient(0, y - 50, 0, y + 50);
    wave.addColorStop(0, "rgba(255, 255, 255, 0)");
    wave.addColorStop(0.5, "rgba(255, 255, 255, 0.55)");
    wave.addColorStop(1, "rgba(255, 255, 255, 0)");
    target.fillStyle = wave;
    target.fillRect(0, y - 50, W, 100);
  }
  target.restore();
}

function edgeAura(target, time, intensity) {
  const edgeShift = 3 + intensity * 12;

  target.save();
  target.filter = `contrast(${1.08 + intensity * 0.25}) saturate(${0.95 + intensity * 0.35}) brightness(${0.82 + intensity * 0.16})`;
  target.drawImage(sourceCanvas, 0, 0);
  target.filter = "none";

  target.globalCompositeOperation = "difference";
  target.globalAlpha = 0.38 + intensity * 0.35;
  target.drawImage(sourceCanvas, -edgeShift, 0);
  target.drawImage(sourceCanvas, edgeShift, 0);

  target.globalCompositeOperation = "screen";
  target.globalAlpha = 0.2 + intensity * 0.36;
  target.filter = `blur(${3 + intensity * 5}px) saturate(2.6)`;
  target.drawImage(sourceCanvas, Math.sin(time * 0.002) * edgeShift, 0);
  target.filter = "none";

  const aura = target.createRadialGradient(W / 2, H * 0.48, 10, W / 2, H * 0.48, W * 0.74);
  aura.addColorStop(0, "rgba(215, 255, 79, 0)");
  aura.addColorStop(0.48, `rgba(36, 246, 255, ${0.03 + intensity * 0.08})`);
  aura.addColorStop(1, `rgba(255, 43, 214, ${0.08 + intensity * 0.18})`);
  target.fillStyle = aura;
  target.fillRect(0, 0, W, H);
  target.restore();
}

function asciiArt(target, time, intensity) {
  const cols = Math.round(60 + (1 - intensity) * 60);
  const cellW = W / cols;
  const cellH = cellW * 1.6;
  const rows = Math.ceil(H / cellH);

  scratchCanvas.width = cols;
  scratchCanvas.height = rows;
  scratchCtx.imageSmoothingEnabled = true;
  scratchCtx.clearRect(0, 0, cols, rows);
  scratchCtx.drawImage(sourceCanvas, 0, 0, cols, rows);
  const data = scratchCtx.getImageData(0, 0, cols, rows).data;

  target.save();
  target.fillStyle = "#03050b";
  target.fillRect(0, 0, W, H);
  target.font = `700 ${Math.round(cellH * 0.95)}px ui-monospace, "Courier New", monospace`;
  target.textAlign = "center";
  target.textBaseline = "middle";

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const idx = (y * cols + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const brightness = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
      if (brightness < 0.08) continue;
      const charIdx = Math.min(
        ASCII_CHARS.length - 1,
        Math.floor((1 - brightness) * ASCII_CHARS.length)
      );
      const char = ASCII_CHARS[charIdx];
      if (char === " ") continue;
      const tint = 0.5 + intensity * 0.5;
      target.fillStyle = `rgba(${Math.round(r * tint + 30)}, ${Math.round(g * tint + 240 * (1 - tint))}, ${Math.round(b * tint + 220 * (1 - tint))}, ${0.75 + brightness * 0.25})`;
      target.fillText(char, x * cellW + cellW / 2, y * cellH + cellH / 2);
    }
  }

  target.globalCompositeOperation = "screen";
  const sweep = (time * 0.12) % H;
  const grad = target.createLinearGradient(0, sweep - 40, 0, sweep + 40);
  grad.addColorStop(0, "rgba(36, 246, 255, 0)");
  grad.addColorStop(0.5, `rgba(36, 246, 255, ${0.12 + intensity * 0.18})`);
  grad.addColorStop(1, "rgba(36, 246, 255, 0)");
  target.fillStyle = grad;
  target.fillRect(0, sweep - 40, W, 80);
  target.restore();
}

function halftoneComic(target, time, intensity) {
  const cell = 10 + Math.round(intensity * 12);
  const cols = Math.ceil(W / cell);
  const rows = Math.ceil(H / cell);
  scratchCanvas.width = cols;
  scratchCanvas.height = rows;
  scratchCtx.imageSmoothingEnabled = true;
  scratchCtx.clearRect(0, 0, cols, rows);
  scratchCtx.drawImage(sourceCanvas, 0, 0, cols, rows);
  const data = scratchCtx.getImageData(0, 0, cols, rows).data;

  target.save();
  target.fillStyle = "#fff7e8";
  target.fillRect(0, 0, W, H);

  const drift = Math.sin(time * 0.001) * 1.4;
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const idx = (y * cols + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const luma = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
      const radius = (1 - luma) * cell * 0.55 + drift * 0.3;
      if (radius < 0.4) continue;
      const px = x * cell + cell / 2;
      const py = y * cell + cell / 2;
      target.fillStyle = `rgb(${Math.round(r * 0.6)}, ${Math.round(g * 0.6)}, ${Math.round(b * 0.6)})`;
      target.beginPath();
      target.arc(px, py, radius, 0, Math.PI * 2);
      target.fill();
    }
  }

  target.globalCompositeOperation = "multiply";
  target.globalAlpha = 0.45 + intensity * 0.25;
  const tint = target.createLinearGradient(0, 0, W, H);
  tint.addColorStop(0, "#ff2bd6");
  tint.addColorStop(0.5, "#ffb84f");
  tint.addColorStop(1, "#24f6ff");
  target.fillStyle = tint;
  target.fillRect(0, 0, W, H);

  target.globalCompositeOperation = "source-over";
  target.globalAlpha = 1;
  target.strokeStyle = "#0a0a14";
  target.lineWidth = 4;
  target.strokeRect(36, 36, W - 72, H - 72);
  target.restore();
}

function crtVhs(target, time, intensity) {
  target.save();
  target.filter = `saturate(${1.1 + intensity * 0.7}) contrast(${1.05 + intensity * 0.25})`;
  target.drawImage(sourceCanvas, 0, 0);
  target.filter = "none";

  const shift = 4 + intensity * 16 + Math.sin(time * 0.003) * 4;
  target.globalCompositeOperation = "screen";
  target.globalAlpha = 0.5;
  target.filter = "sepia(1) saturate(8) hue-rotate(-30deg)";
  target.drawImage(sourceCanvas, -shift, 0);
  target.filter = "sepia(1) saturate(8) hue-rotate(180deg)";
  target.drawImage(sourceCanvas, shift, 0);
  target.filter = "none";
  target.globalCompositeOperation = "source-over";

  target.globalAlpha = 0.4 + intensity * 0.3;
  for (let y = 0; y < H; y += 3) {
    target.fillStyle = y % 6 === 0
      ? `rgba(0, 0, 0, ${0.18 + intensity * 0.18})`
      : `rgba(255, 255, 255, ${0.02 + intensity * 0.04})`;
    target.fillRect(0, y, W, 1);
  }

  target.globalAlpha = 0.08 + intensity * 0.18;
  for (let i = 0; i < 80; i += 1) {
    target.fillStyle = Math.random() > 0.5 ? "#ffffff" : "#000000";
    target.fillRect(Math.random() * W, Math.random() * H, randomBetween(1, 3), randomBetween(1, 3));
  }
  target.globalAlpha = 1;

  const trackY = (time * (0.18 + intensity * 0.4)) % H;
  const trackHeight = 30 + intensity * 60;
  target.globalCompositeOperation = "screen";
  target.fillStyle = `rgba(255, 255, 255, ${0.06 + intensity * 0.12})`;
  target.fillRect(0, trackY, W, trackHeight);
  target.fillStyle = `rgba(255, 43, 214, ${0.08 + intensity * 0.14})`;
  target.fillRect(0, trackY + trackHeight * 0.4, W, 4);
  target.globalCompositeOperation = "source-over";

  target.fillStyle = "rgba(255, 255, 255, 0.78)";
  target.font = "700 28px ui-monospace, monospace";
  target.textAlign = "left";
  target.fillText(`PLAY  SP  ${BRAND_YEAR}`, 70, 70);
  target.textAlign = "right";
  target.fillText("  REC  ●", W - 70, 70);

  const corner = target.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, W * 0.78);
  corner.addColorStop(0, "rgba(0, 0, 0, 0)");
  corner.addColorStop(1, "rgba(0, 0, 0, 0.72)");
  target.fillStyle = corner;
  target.fillRect(0, 0, W, H);
  target.restore();
}

function addCompareOverlay(target) {
  const splitX = Math.round(W * compareSplit);

  target.save();
  target.beginPath();
  target.rect(0, 0, splitX, H);
  target.clip();
  target.drawImage(sourceCanvas, 0, 0);
  target.restore();

  target.save();
  target.strokeStyle = "rgba(255, 255, 255, 0.95)";
  target.lineWidth = 4;
  target.shadowColor = "rgba(36, 246, 255, 0.95)";
  target.shadowBlur = 18;
  target.beginPath();
  target.moveTo(splitX, 0);
  target.lineTo(splitX, H);
  target.stroke();

  target.shadowBlur = 0;
  target.fillStyle = "rgba(5, 8, 16, 0.78)";
  target.fillRect(58, 54, 150, 42);
  target.fillRect(W - 208, 54, 150, 42);
  target.fillStyle = "#eef7ff";
  target.font = "900 22px Inter, Arial, sans-serif";
  target.textAlign = "center";
  target.fillText("ORIGINAL", 133, 82);
  target.fillText("EFFECT", W - 133, 82);
  target.restore();
}

function render(time = 0) {
  if (isPaused) {
    animationId = requestAnimationFrame(render);
    return;
  }

  const intensity = Number(intensityRange.value) / 100;
  const effect = effectSelect.value;

  ctx.clearRect(0, 0, W, H);

  if (showOriginal.checked) {
    drawSourceFrame(time, 1);
    ctx.drawImage(sourceCanvas, 0, 0);
    animationId = requestAnimationFrame(render);
    return;
  }

  if (effect !== "zoom") {
    drawSourceFrame(time, 1);
  }

  switch (effect) {
    case "neon": neonPulse(ctx, time, intensity); break;
    case "glitch": glitch(ctx, time, intensity); break;
    case "scanlines": cyberpunkScanlines(ctx, time, intensity); break;
    case "particles": particleRain(ctx, time, intensity); break;
    case "zoom": cinematicZoom(ctx, time, intensity); break;
    case "duotone": duotonePop(ctx, time, intensity); break;
    case "hologram": hologramDrift(ctx, time, intensity); break;
    case "pixel": pixelMosaic(ctx, time, intensity); break;
    case "thermal": thermalVision(ctx, time, intensity); break;
    case "edge": edgeAura(ctx, time, intensity); break;
    case "imageparticles": particlesFromImage(ctx, time, intensity); break;
    case "ascii": asciiArt(ctx, time, intensity); break;
    case "halftone": halftoneComic(ctx, time, intensity); break;
    case "crtvhs": crtVhs(ctx, time, intensity); break;
  }

  addVignette(ctx, 0.44);
  drawFrameChrome(ctx, time);
  addPosterTitle(ctx, time);

  if (compareMode.checked) {
    addCompareOverlay(ctx);
  }

  animationId = requestAnimationFrame(render);
}

function handleLoadedImage(image, source) {
  uploadedImage = image;
  invalidateMaskCache();
  invalidateTitleParticles();
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  const palette = extractPaletteFromImage(image);
  imageInfo.textContent = `${source} · ${width} × ${height}px`;
  renderPaletteSwatches(palette);
  buildImageParticles();
  triggerReveal();
  updateStatusText(`Nahraté: ${source}`);
  showToast(`Obrázok načítaný (${width}×${height})`, "success");
}

function loadImageFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    showToast("Vyber platný obrázkový súbor", "error");
    statusText.textContent = "Vyber platný obrázkový súbor";
    return;
  }

  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
  }

  objectUrl = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    const label = `${file.name} · ${formatFileSize(file.size)} · ${file.type || "image"}`;
    handleLoadedImage(image, label);
  };
  image.onerror = () => {
    updateStatusText("Obrázok sa nepodarilo načítať");
    imageInfo.textContent = "Žiadny vlastný obrázok nie je nahratý";
    URL.revokeObjectURL(objectUrl);
    objectUrl = null;
    showToast("Obrázok sa nepodarilo načítať", "error");
  };
  image.src = objectUrl;
}

function buildExportCanvas() {
  const [exportWidth, exportHeight] = exportSize.value.split("x").map(Number);
  const outputCanvas = document.createElement("canvas");
  const outputCtx = outputCanvas.getContext("2d");
  outputCanvas.width = exportWidth;
  outputCanvas.height = exportHeight;
  outputCtx.fillStyle = "#03050b";
  outputCtx.fillRect(0, 0, exportWidth, exportHeight);

  const scale = Math.max(exportWidth / W, exportHeight / H);
  const drawWidth = W * scale;
  const drawHeight = H * scale;
  outputCtx.drawImage(
    canvas,
    (exportWidth - drawWidth) / 2,
    (exportHeight - drawHeight) / 2,
    drawWidth,
    drawHeight
  );
  return outputCanvas;
}

function exportCanvas() {
  const mimeType = exportFormat.value === "jpeg" ? "image/jpeg" : "image/png";
  const extension = exportFormat.value === "jpeg" ? "jpg" : "png";
  const outputCanvas = buildExportCanvas();
  const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const filename = `CyberPoster_FX_${timestamp}.${extension}`;

  outputCanvas.toBlob((blob) => {
    if (!blob) {
      showToast("Export sa nepodaril", "error");
      return;
    }
    lastExportBlob = { blob, filename, mime: mimeType };
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Uložené ako ${extension.toUpperCase()} (${formatFileSize(blob.size)})`, "success");
    updateShareButton();
  }, mimeType, 0.92);
}

function getRecorderMimeType() {
  const types = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
    "video/mp4"
  ];
  return types.find((type) => window.MediaRecorder && MediaRecorder.isTypeSupported(type)) || "";
}

function exportWebmAnimation() {
  if (isRecording) return;

  if (!canvas.captureStream || !window.MediaRecorder) {
    showToast("Prehliadač nepodporuje export WebM", "error");
    updateStatusText("Tento prehliadač nepodporuje export animácie");
    return;
  }

  const mimeType = getRecorderMimeType();
  const stream = canvas.captureStream(30);
  const chunks = [];
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

  isRecording = true;
  recordBtn.disabled = true;
  recordBtn.textContent = "Nahrávam…";
  recordSpinner.classList.add("is-active");
  showToast("Nahrávam 4 sekundový loop", "info", 1800);

  const startedAt = performance.now();
  const duration = 4000;
  recordCountdownId = window.setInterval(() => {
    const remaining = Math.max(0, duration - (performance.now() - startedAt));
    recordTimer.textContent = `${(remaining / 1000).toFixed(1)}s`;
  }, 80);

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.onstop = () => {
    clearInterval(recordCountdownId);
    recordSpinner.classList.remove("is-active");
    recordTimer.textContent = "4.0s";

    const finalType = mimeType || "video/webm";
    const blob = new Blob(chunks, { type: finalType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    const extension = finalType.includes("mp4") ? "mp4" : "webm";
    const filename = `CyberPoster_FX_loop_${timestamp}.${extension}`;

    link.href = url;
    link.download = filename;
    link.click();
    lastExportBlob = { blob, filename, mime: finalType };

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    stream.getTracks().forEach((track) => track.stop());
    isRecording = false;
    recordBtn.disabled = false;
    recordBtn.textContent = "Export WebM";
    showToast(`WebM uložené (${formatFileSize(blob.size)})`, "success");
    updateStatusText("Animácia bola exportovaná");
    updateShareButton();
  };

  recorder.start();
  window.setTimeout(() => {
    if (recorder.state === "recording") {
      recorder.stop();
    }
  }, duration);
}

function updateShareButton() {
  if (!lastExportBlob) {
    shareBtn.hidden = true;
    return;
  }
  if (!navigator.canShare) {
    shareBtn.hidden = true;
    return;
  }
  try {
    const file = new File([lastExportBlob.blob], lastExportBlob.filename, { type: lastExportBlob.mime });
    if (navigator.canShare({ files: [file] })) {
      shareBtn.hidden = false;
    } else {
      shareBtn.hidden = true;
    }
  } catch (err) {
    shareBtn.hidden = true;
  }
}

async function shareExport() {
  if (!lastExportBlob || !navigator.share) {
    showToast("Zdieľanie nie je podporované", "error");
    return;
  }
  try {
    const file = new File([lastExportBlob.blob], lastExportBlob.filename, { type: lastExportBlob.mime });
    await navigator.share({
      title: "CyberPoster FX",
      text: "Plagát vytvorený v CyberPoster FX",
      files: [file]
    });
  } catch (err) {
    if (err.name !== "AbortError") {
      showToast(`Zdieľanie zlyhalo: ${err.message || err.name}`, "error");
    }
  }
}

function getActivePalette() {
  const swatches = Array.from(paletteSwatches.querySelectorAll(".swatch-btn"))
    .map((button) => button.style.getPropertyValue("--swatch"))
    .filter(Boolean);
  return swatches.length ? swatches : defaultPalette;
}

function createVariant() {
  const palette = getActivePalette();
  return {
    effect: pickRandom(effectIds),
    intensity: Math.round(randomBetween(48, 92)).toString(),
    title: pickRandom(titleIdeas),
    color: pickRandom(palette),
    size: Math.round(randomBetween(82, 118)).toString(),
    position: Math.round(randomBetween(14, 30)).toString()
  };
}

function applyVariant(variant) {
  effectSelect.value = variant.effect;
  intensityRange.value = variant.intensity;
  titleInput.value = variant.title;
  titleColorInput.value = variant.color;
  titleSizeRange.value = variant.size;
  titlePositionRange.value = variant.position;
  showOriginal.checked = false;
  setCompareMode(false);
  invalidateTitleParticles();
  invalidateMaskCache();
  updateControlOutputs();
  updateStatusText(`Variant ${variant.title} je aktívny`);
}

function drawVariantPreview(previewCanvas, variant) {
  const previewCtx = previewCanvas.getContext("2d");
  const w = previewCanvas.width;
  const h = previewCanvas.height;

  drawSourceFrame(performance.now(), 1);
  previewCtx.clearRect(0, 0, w, h);
  previewCtx.drawImage(sourceCanvas, 0, 0, w, h);

  const intensity = Number(variant.intensity) / 100;
  const gradient = previewCtx.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, variant.color);
  gradient.addColorStop(0.55, "#ff2bd6");
  gradient.addColorStop(1, "#24f6ff");

  previewCtx.save();
  previewCtx.globalCompositeOperation = variant.effect === "thermal" ? "color" : "screen";
  previewCtx.globalAlpha = 0.28 + intensity * 0.38;
  previewCtx.fillStyle = gradient;
  previewCtx.fillRect(0, 0, w, h);

  if (variant.effect === "glitch" || variant.effect === "hologram" || variant.effect === "crtvhs") {
    previewCtx.globalAlpha = 0.5;
    for (let y = 10; y < h; y += 18) {
      const offset = randomBetween(-12, 12) * intensity;
      previewCtx.drawImage(previewCanvas, 0, y, w, 5, offset, y, w, 5);
    }
  }

  if (variant.effect === "pixel" || variant.effect === "imageparticles" || variant.effect === "halftone") {
    previewCtx.globalAlpha = 0.34;
    previewCtx.fillStyle = "#03050b";
    for (let x = 0; x < w; x += 12) previewCtx.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 12) previewCtx.fillRect(0, y, w, 1);
  }

  if (variant.effect === "ascii") {
    previewCtx.globalAlpha = 0.62;
    previewCtx.fillStyle = "#03050b";
    previewCtx.fillRect(0, 0, w, h);
    previewCtx.fillStyle = variant.color;
    previewCtx.font = "700 9px ui-monospace, monospace";
    previewCtx.textAlign = "left";
    for (let y = 10; y < h; y += 9) {
      previewCtx.fillText("@#*+=:.", 6 + (y % 14), y);
    }
  }

  previewCtx.globalCompositeOperation = "source-over";
  previewCtx.globalAlpha = 0.8;
  previewCtx.fillStyle = "rgba(5, 8, 16, 0.68)";
  previewCtx.fillRect(0, 0, w, 36);
  previewCtx.fillStyle = variant.color;
  previewCtx.font = "900 15px Arial, sans-serif";
  previewCtx.textAlign = "center";
  previewCtx.fillText(variant.title, w / 2, 24);
  previewCtx.restore();
}

function generateVariants() {
  variantGrid.innerHTML = "";
  for (let i = 0; i < 3; i += 1) {
    const variant = createVariant();
    const button = document.createElement("button");
    const preview = document.createElement("canvas");
    const label = document.createElement("span");

    button.type = "button";
    button.className = "variant-card";
    preview.width = 160;
    preview.height = 200;
    label.textContent = `${variant.effect} · ${variant.intensity}%`;
    button.append(preview, label);
    button.addEventListener("click", () => applyVariant(variant));
    variantGrid.append(button);
    drawVariantPreview(preview, variant);
  }
  updateStatusText("Tri varianty sú pripravené");
}

function resetApp() {
  uploadedImage = null;
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
    objectUrl = null;
  }
  fileInput.value = "";
  effectSelect.value = "neon";
  intensityRange.value = "65";
  titleInput.value = "NEON CITY";
  titleColorInput.value = "#f7fbff";
  titleSizeRange.value = "104";
  titlePositionRange.value = "16";
  maskTitle.checked = false;
  animateTitle.checked = false;
  showOriginal.checked = false;
  setCompareMode(false);
  exportFormat.value = "png";
  exportSize.value = "1080x1350";
  imageInfo.textContent = "Žiadny vlastný obrázok nie je nahratý";
  variantGrid.innerHTML = "";
  lastExportBlob = null;
  shareBtn.hidden = true;
  renderPaletteSwatches(defaultPalette);
  invalidateMaskCache();
  invalidateTitleParticles();
  updateControlOutputs();
  updateStatusText("Demo vizuál je pripravený");
  initParticles();
  buildImageParticles();
  showToast("Editor zresetovaný", "info", 1600);
}

function handleKeyboardShortcut(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target;
  const tag = (target && target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (target && target.isContentEditable) return;

  const key = event.key;

  if (key === "r" || key === "R") {
    event.preventDefault();
    randomizeLook();
    return;
  }
  if (key === "e" || key === "E") {
    event.preventDefault();
    exportCanvas();
    return;
  }
  if (key === " ") {
    event.preventDefault();
    resetApp();
    return;
  }
  if (key === "v" || key === "V") {
    event.preventDefault();
    setCompareMode(!compareMode.checked);
    return;
  }
  if (key === "o" || key === "O") {
    event.preventDefault();
    showOriginal.checked = !showOriginal.checked;
    if (showOriginal.checked) setCompareMode(false);
    updateStatusText();
    return;
  }
  if (effectKeyMap[key]) {
    event.preventDefault();
    effectSelect.value = effectKeyMap[key];
    showOriginal.checked = false;
    invalidateMaskCache();
    invalidateTitleParticles();
    updateStatusText(`Efekt: ${effectKeyMap[key]}`);
    return;
  }
  if (key === "ArrowUp" || key === "ArrowDown") {
    event.preventDefault();
    const delta = key === "ArrowUp" ? 5 : -5;
    const next = Math.min(100, Math.max(0, Number(intensityRange.value) + delta));
    intensityRange.value = next.toString();
    updateControlOutputs();
    return;
  }
  if ((key === "ArrowLeft" || key === "ArrowRight") && compareMode.checked) {
    event.preventDefault();
    const delta = key === "ArrowRight" ? 0.04 : -0.04;
    compareSplit = Math.min(1, Math.max(0, compareSplit + delta));
    canvasFrame.style.setProperty("--compare-pos", `${compareSplit * 100}%`);
  }
}

fileInput.addEventListener("change", (event) => {
  loadImageFile(event.target.files[0]);
});

["dragenter", "dragover"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add("is-over");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove("is-over");
  });
});

dropZone.addEventListener("drop", (event) => {
  const file = event.dataTransfer.files[0];
  loadImageFile(file);
});

dropZone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    fileInput.click();
  }
});

[
  intensityRange,
  titleSizeRange,
  titlePositionRange,
  titleColorInput
].forEach((control) => {
  control.addEventListener("input", () => {
    updateControlOutputs();
    if (control === titleSizeRange || control === titlePositionRange) {
      invalidateMaskCache();
      invalidateTitleParticles();
    }
  });
});

titleInput.addEventListener("input", () => {
  updateTitleCounter();
  invalidateTitleParticles();
});

showOriginal.addEventListener("change", () => {
  if (showOriginal.checked) {
    setCompareMode(false);
  }
  updateStatusText();
});

compareMode.addEventListener("change", () => {
  setCompareMode(compareMode.checked);
});

maskTitle.addEventListener("change", () => {
  invalidateMaskCache();
  updateStatusText(maskTitle.checked ? "Nadpis sa maskuje za svetlými časťami obrazu" : undefined);
});

animateTitle.addEventListener("change", () => {
  invalidateTitleParticles();
  updateStatusText(animateTitle.checked ? "Animovaný (rozpadnutý) nadpis je zapnutý" : undefined);
});

effectSelect.addEventListener("change", () => {
  if (effectSelect.value === "imageparticles" && !imageParticles.length) {
    buildImageParticles();
  }
  showOriginal.checked = false;
  invalidateMaskCache();
  updateStatusText();
});

presetButtons.forEach((button) => {
  button.addEventListener("click", () => {
    applyPreset(button.dataset.preset);
  });
});

canvasFrame.addEventListener("pointerdown", (event) => {
  if (!compareMode.checked) return;
  isDraggingCompare = true;
  updateComparePosition(event.clientX);
  canvasFrame.setPointerCapture(event.pointerId);
});

canvasFrame.addEventListener("pointermove", (event) => {
  const rect = canvasFrame.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;
  const tiltX = (x - 0.5) * 14;
  const tiltY = (0.5 - y) * 10;

  canvasFrame.style.setProperty("--tilt-x", `${tiltX.toFixed(2)}deg`);
  canvasFrame.style.setProperty("--tilt-y", `${tiltY.toFixed(2)}deg`);
  canvasFrame.style.setProperty("--glare-x", `${Math.round(x * 100)}%`);
  canvasFrame.style.setProperty("--glare-y", `${Math.round(y * 100)}%`);
  canvasFrame.style.setProperty("--glare-opacity", "0.42");

  if (isDraggingCompare) {
    updateComparePosition(event.clientX);
  }
});

canvasFrame.addEventListener("pointerup", (event) => {
  isDraggingCompare = false;
  if (canvasFrame.hasPointerCapture(event.pointerId)) {
    canvasFrame.releasePointerCapture(event.pointerId);
  }
});

canvasFrame.addEventListener("pointercancel", () => {
  isDraggingCompare = false;
});

canvasFrame.addEventListener("pointerleave", () => {
  if (isDraggingCompare) return;
  canvasFrame.style.setProperty("--tilt-x", "0deg");
  canvasFrame.style.setProperty("--tilt-y", "0deg");
  canvasFrame.style.setProperty("--glare-opacity", "0");
});

exportBtn.addEventListener("click", exportCanvas);
recordBtn.addEventListener("click", exportWebmAnimation);
shareBtn.addEventListener("click", shareExport);
randomBtn.addEventListener("click", randomizeLook);
variantBtn.addEventListener("click", generateVariants);
resetBtn.addEventListener("click", resetApp);

document.addEventListener("keydown", handleKeyboardShortcut);

document.addEventListener("visibilitychange", () => {
  isPaused = document.hidden && !isRecording;
});

window.addEventListener("beforeunload", () => {
  if (animationId) cancelAnimationFrame(animationId);
});

initParticles();
renderPaletteSwatches(defaultPalette);
buildImageParticles();
updateControlOutputs();
if (animationId) {
  cancelAnimationFrame(animationId);
}
animationId = requestAnimationFrame(render);
