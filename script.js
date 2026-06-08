const introLoader = document.getElementById("intro-loader");
const toast = document.querySelector(".toast");
const matrixCanvas = document.getElementById("matrix-canvas");
const vault3dCanvas = document.getElementById("vault3d-canvas");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let toastTimer;

function finishIntro() {
  document.body.classList.remove("is-loading");
  document.body.classList.add("is-ready");

  if (!introLoader) return;
  introLoader.classList.add("is-hidden");
  window.setTimeout(() => introLoader.remove(), 760);
}

function showToast(message) {
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2200);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.left = "-999px";
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }

    return true;
  } catch (error) {
    return false;
  }
}

window.addEventListener("load", () => {
  const delay = prefersReducedMotion.matches ? 450 : 2450;
  window.setTimeout(finishIntro, delay);
});

document.querySelectorAll(".field-copy").forEach((button) => {
  button.addEventListener("click", () => {
    const row = button.closest(".credential-row");
    const label = row?.querySelector("span")?.textContent.trim() || "Dato";
    const value = row?.querySelector("input")?.value.trim();

    if (!value) {
      showToast("No hay dato para copiar");
      return;
    }

    copyText(value).then((copied) => {
      showToast(copied ? `${label} copiado` : "No se pudo copiar automaticamente");
    });
  });
});

document.querySelectorAll(".field-reveal").forEach((button) => {
  button.addEventListener("click", () => {
    const input = button.closest(".credential-control")?.querySelector("input");
    if (!input) return;

    const isHidden = input.type === "password";
    input.type = isHidden ? "text" : "password";
    button.textContent = isHidden ? "Ocultar" : "Ver";
  });
});

document.querySelectorAll(".account-card").forEach((card) => {
  card.addEventListener("pointermove", (event) => {
    const rect = card.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const px = x / rect.width;
    const py = y / rect.height;

    card.style.setProperty("--mx", `${x}px`);
    card.style.setProperty("--my", `${y}px`);

    if (!prefersReducedMotion.matches) {
      card.style.setProperty("--tilt-x", `${(0.5 - py) * 5}deg`);
      card.style.setProperty("--tilt-y", `${(px - 0.5) * 5}deg`);
    }
  });

  card.addEventListener("pointerleave", () => {
    card.style.setProperty("--mx", "50%");
    card.style.setProperty("--my", "0%");
    card.style.setProperty("--tilt-x", "0deg");
    card.style.setProperty("--tilt-y", "0deg");
  });
});

function initMatrix() {
  if (!matrixCanvas || prefersReducedMotion.matches) return;

  const ctx = matrixCanvas.getContext("2d");
  const glyphs = "01 RMX STREAMING FRANCK ACCESS";
  let width = 0;
  let height = 0;
  let columns = 0;
  let drops = [];

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    matrixCanvas.width = Math.floor(width * ratio);
    matrixCanvas.height = Math.floor(height * ratio);
    matrixCanvas.style.width = `${width}px`;
    matrixCanvas.style.height = `${height}px`;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    columns = Math.ceil(width / 18);
    drops = Array.from({ length: columns }, () => Math.random() * height);
  }

  function draw() {
    ctx.fillStyle = "rgba(3, 3, 3, 0.12)";
    ctx.fillRect(0, 0, width, height);
    ctx.font = "700 13px Consolas, monospace";
    ctx.fillStyle = "rgba(229, 9, 20, 0.72)";

    drops.forEach((drop, index) => {
      const char = glyphs[Math.floor(Math.random() * glyphs.length)];
      const x = index * 18;
      ctx.fillText(char, x, drop);
      drops[index] = drop > height + Math.random() * 900 ? 0 : drop + 18;
    });

    window.requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", resize);
  draw();
}

function initVault3D() {
  if (!vault3dCanvas) return;

  const ctx = vault3dCanvas.getContext("2d");
  let width = 0;
  let height = 0;
  let ratio = 1;
  let t = 0;
  let mouseX = 0;
  let mouseY = 0;
  const particles = Array.from({ length: 82 }, (_, index) => ({
    angle: (index / 82) * Math.PI * 2,
    radius: 160 + Math.random() * 230,
    y: -130 + Math.random() * 260,
    speed: 0.25 + Math.random() * 0.55,
    size: 1 + Math.random() * 2.6
  }));

  function resize() {
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    vault3dCanvas.width = Math.floor(width * ratio);
    vault3dCanvas.height = Math.floor(height * ratio);
    vault3dCanvas.style.width = `${width}px`;
    vault3dCanvas.style.height = `${height}px`;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function project(x, y, z, focal = 760) {
    const scale = focal / (focal + z);
    return {
      x: width * 0.5 + x * scale + mouseX * 18,
      y: height * 0.38 + y * scale + mouseY * 14,
      scale
    };
  }

  function drawRing(radius, tilt, rotation, color, alpha, widthLine) {
    const points = [];
    const steps = 190;
    for (let i = 0; i <= steps; i += 1) {
      const a = (i / steps) * Math.PI * 2 + rotation;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a) * radius * Math.cos(tilt);
      const z = Math.sin(a) * radius * Math.sin(tilt);
      points.push(project(x, y, z));
    }

    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = widthLine;
    ctx.shadowBlur = 22;
    ctx.shadowColor = color;
    ctx.stroke();
  }

  function drawScanLine() {
    const y = height * 0.38 + Math.sin(t * 1.8) * 98;
    const gradient = ctx.createLinearGradient(width * 0.18, y, width * 0.82, y);
    gradient.addColorStop(0, "rgba(229, 9, 20, 0)");
    gradient.addColorStop(0.5, "rgba(255, 43, 58, 0.42)");
    gradient.addColorStop(1, "rgba(229, 9, 20, 0)");
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 16;
    ctx.shadowColor = "rgba(229, 9, 20, 0.65)";
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width * 0.2, y);
    ctx.lineTo(width * 0.8, y);
    ctx.stroke();
  }

  function drawCore() {
    const center = project(0, 0, 0);
    const size = Math.min(width, height) < 720 ? 54 : 78;
    const glow = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, size * 2.7);
    glow.addColorStop(0, "rgba(255, 36, 50, 0.42)");
    glow.addColorStop(0.36, "rgba(229, 9, 20, 0.16)");
    glow.addColorStop(1, "rgba(229, 9, 20, 0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(center.x, center.y, size * 2.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 28;
    ctx.shadowColor = "rgba(229, 9, 20, 0.72)";
    ctx.fillStyle = "rgba(7, 7, 8, 0.78)";
    ctx.strokeStyle = "rgba(255, 80, 92, 0.72)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(center.x, center.y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.font = `900 ${Math.round(size * 0.36)}px Segoe UI, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("RMX", center.x, center.y - 5);
    ctx.fillStyle = "rgba(255, 198, 203, 0.72)";
    ctx.font = `800 ${Math.round(size * 0.14)}px Segoe UI, system-ui, sans-serif`;
    ctx.fillText("STREAMING", center.x, center.y + size * 0.28);
  }

  function drawParticles() {
    particles.forEach((particle) => {
      const angle = particle.angle + t * particle.speed;
      const wobble = Math.sin(t * 1.4 + particle.angle) * 22;
      const x = Math.cos(angle) * particle.radius;
      const z = Math.sin(angle) * particle.radius;
      const y = particle.y + wobble;
      const point = project(x, y, z);
      const alpha = Math.max(0.08, Math.min(0.65, point.scale * 0.45));

      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.size > 2.2 ? "rgba(137, 228, 255, 0.82)" : "rgba(255, 45, 60, 0.82)";
      ctx.shadowBlur = 12;
      ctx.shadowColor = ctx.fillStyle;
      ctx.beginPath();
      ctx.arc(point.x, point.y, particle.size * point.scale, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    t += 0.011;
    const base = Math.min(width, height);
    const ringBase = Math.max(170, Math.min(330, base * 0.36));

    drawParticles();
    drawRing(ringBase, 1.05, t * 0.85, "rgba(229, 9, 20, 0.92)", 0.62, 1.4);
    drawRing(ringBase * 0.76, -0.78, -t * 0.95, "rgba(137, 228, 255, 0.62)", 0.32, 1);
    drawRing(ringBase * 0.52, 1.4, t * 1.2, "rgba(255, 255, 255, 0.46)", 0.22, 1);
    drawScanLine();
    drawCore();
    window.requestAnimationFrame(draw);
  }

  window.addEventListener("pointermove", (event) => {
    mouseX = (event.clientX / width - 0.5) || 0;
    mouseY = (event.clientY / height - 0.5) || 0;
  });

  resize();
  window.addEventListener("resize", resize);
  draw();
}

initMatrix();
initVault3D();
