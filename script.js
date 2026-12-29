/* ==========================================================================
   Apoorva & Rishabh — Interactive Wedding Invitation Logic
   ========================================================================== */

// Paste your deployed Google Apps Script Web App URL here to save RSVPs and wishes.
const GOOGLE_APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwCHWLsdn12bNYaKiq3G4X__XjTWbhSRU0cs-CYXFygryc1S-FuidkISTJoKdpOSkvw/exec";

async function saveToGoogleSheet(payload) {
  if (!GOOGLE_APPS_SCRIPT_URL) {
    console.info(`${payload.type} demo payload (Google Sheets is not connected):`, payload);
    return false;
  }

  const requestId = `sheet-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const frameName = `sheet-response-${requestId}`;
  const frame = document.createElement("iframe");
  frame.name = frameName;
  frame.hidden = true;

  const form = document.createElement("form");
  form.method = "POST";
  form.action = GOOGLE_APPS_SCRIPT_URL;
  form.target = frameName;
  form.hidden = true;

  const payloadInput = document.createElement("input");
  payloadInput.type = "hidden";
  payloadInput.name = "payload";
  payloadInput.value = JSON.stringify({ ...payload, requestId });

  const requestIdInput = document.createElement("input");
  requestIdInput.type = "hidden";
  requestIdInput.name = "requestId";
  requestIdInput.value = requestId;

  form.append(payloadInput, requestIdInput);
  document.body.append(frame, form);

  return new Promise((resolve, reject) => {
    let timeoutId;
    const cleanup = () => {
      clearTimeout(timeoutId);
      window.removeEventListener("message", handleMessage);
      form.remove();
      frame.remove();
    };

    const handleMessage = (event) => {
      if (
        event.data?.type !== "spreadsheet-submit" ||
        event.data.requestId !== requestId
      ) return;

      cleanup();
      if (event.data.ok) {
        resolve(true);
      } else {
        reject(new Error("Google Sheets could not save this submission."));
      }
    };

    window.addEventListener("message", handleMessage);
    timeoutId = window.setTimeout(() => {
      cleanup();
      reject(new Error("Timed out waiting for Google Sheets to confirm the submission."));
    }, 20000);

    try {
      form.submit();
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}

function loadWishesFromGoogleSheet() {
  const requestId = `wishes-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const frame = document.createElement("iframe");
  frame.hidden = true;
  document.body.append(frame);

  const url = new URL(GOOGLE_APPS_SCRIPT_URL);
  url.searchParams.set("action", "listWishes");
  url.searchParams.set("requestId", requestId);

  return new Promise((resolve, reject) => {
    let timeoutId;
    const cleanup = () => {
      clearTimeout(timeoutId);
      window.removeEventListener("message", handleMessage);
      frame.remove();
    };

    const handleMessage = (event) => {
      if (
        event.data?.type !== "spreadsheet-wishes" ||
        event.data.requestId !== requestId
      ) return;

      cleanup();
      if (!event.data.ok || !Array.isArray(event.data.wishes)) {
        reject(new Error("Google Sheets could not load the saved wishes."));
        return;
      }
      resolve(event.data.wishes);
    };

    window.addEventListener("message", handleMessage);
    timeoutId = window.setTimeout(() => {
      cleanup();
      reject(new Error("Timed out while loading wishes from Google Sheets."));
    }, 20000);

    try {
      frame.src = url.toString();
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}

// Target wedding date: 11 February, 2027 at 7:00 PM IST
const WEDDING_DATE_ISO = "2027-02-11T19:00:00+05:30";

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ==========================================================================
   1. 120 FPS 4-CORNERED STAR SPARKLE CURSOR TRAIL
   ========================================================================== */
(function initSparkleCursor() {
  const canvas = document.getElementById("sparkle-canvas");
  if (!canvas || prefersReducedMotion) return;
  const ctx = canvas.getContext("2d", { alpha: true });

  // Pre-render crisp concave 4-pointed star sprites for ultra-fast 120fps blitting
  const palette = ["#FFF5D6", "#F3DFA2", "#D4AF37", "#FFE6A3", "#E6ECF8"];
  const sprites = palette.map((color) => {
    const off = document.createElement("canvas");
    const s = 44;
    off.width = s;
    off.height = s;
    const octx = off.getContext("2d");
    const c = s / 2;

    // Soft radial glow behind the star
    const glow = octx.createRadialGradient(c, c, 0, c, c, c);
    glow.addColorStop(0, color);
    glow.addColorStop(0.35, color + "66");
    glow.addColorStop(1, color + "00");
    octx.fillStyle = glow;
    octx.beginPath();
    octx.arc(c, c, c, 0, Math.PI * 2);
    octx.fill();

    // Concave 4-cornered diamond star
    const outer = 16;
    const inner = 3.2;
    octx.fillStyle = color;
    octx.beginPath();
    octx.moveTo(c, c - outer);
    octx.quadraticCurveTo(c + inner * 0.4, c - inner * 0.4, c + outer, c);
    octx.quadraticCurveTo(c + inner * 0.4, c + inner * 0.4, c, c + outer);
    octx.quadraticCurveTo(c - inner * 0.4, c + inner * 0.4, c - outer, c);
    octx.quadraticCurveTo(c - inner * 0.4, c - inner * 0.4, c, c - outer);
    octx.closePath();
    octx.fill();
    return off;
  });

  const particles = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let lastX = null;
  let lastY = null;
  let lastFrame = performance.now();
  let running = false;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnStar(x, y) {
    if (particles.length > 160) particles.shift();
    particles.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 28,
      vy: 14 + Math.random() * 28,
      size: 11 + Math.random() * 14,
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 3.6,
      life: 1,
      decay: 1.45 + Math.random() * 0.85,
      sprite: sprites[Math.floor(Math.random() * sprites.length)]
    });
  }

  function handlePoint(x, y) {
    if (lastX === null || lastY === null) {
      spawnStar(x, y);
    } else {
      const dx = x - lastX;
      const dy = y - lastY;
      const dist = Math.hypot(dx, dy);
      const step = 12;
      if (dist >= 4) {
        const count = Math.min(6, Math.max(1, Math.floor(dist / step)));
        for (let i = 1; i <= count; i++) {
          const t = i / count;
          spawnStar(lastX + dx * t, lastY + dy * t);
        }
      }
    }
    lastX = x;
    lastY = y;
    if (!running) {
      running = true;
      lastFrame = performance.now();
      requestAnimationFrame(tick);
    }
  }

  function onPointer(e) {
    if (typeof e.getCoalescedEvents === "function") {
      const coalesced = e.getCoalescedEvents();
      if (coalesced.length > 0) {
        for (const pt of coalesced) handlePoint(pt.clientX, pt.clientY);
        return;
      }
    }
    handlePoint(e.clientX, e.clientY);
  }

  function tick(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    ctx.clearRect(0, 0, width, height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= p.decay * dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      const scale = p.size * (0.45 + 0.55 * p.life);
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.drawImage(p.sprite, -scale / 2, -scale / 2, scale, scale);
      ctx.restore();
    }

    if (particles.length > 0) {
      requestAnimationFrame(tick);
    } else {
      running = false;
      ctx.clearRect(0, 0, width, height);
    }
  }

  resize();
  window.addEventListener("resize", resize);
  const pointerEvent = "onpointerrawupdate" in window ? "pointerrawupdate" : "pointermove";
  window.addEventListener(pointerEvent, onPointer, { passive: true });
  window.addEventListener("pointerleave", () => { lastX = null; lastY = null; }, { passive: true });
})();

/* ==========================================================================
   2. GENTLE FALLING FLOWER PETALS LAYER
   ========================================================================== */
(function initFallingPetals() {
  const canvas = document.getElementById("petals-canvas");
  if (!canvas || prefersReducedMotion) return;
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let dpr = 1;

  // Deep ruby velvet (bridal lehenga nod), soft rose blush & champagne gold petals
  const colors = [
    { top: "rgba(155, 30, 56, 0.44)", bot: "rgba(92, 14, 34, 0.24)" },
    { top: "rgba(210, 118, 138, 0.32)", bot: "rgba(138, 46, 72, 0.16)" },
    { top: "rgba(236, 206, 134, 0.28)", bot: "rgba(176, 132, 48, 0.14)" }
  ];

  const petals = [];
  const PETAL_COUNT = 26;

  function makePetal(randomY) {
    const shade = colors[Math.floor(Math.random() * colors.length)];
    return {
      x: Math.random() * (width || window.innerWidth),
      y: randomY ? Math.random() * (height || window.innerHeight) : -24 - Math.random() * 60,
      rx: 5 + Math.random() * 5.5,
      ry: 8 + Math.random() * 7.5,
      speedY: 18 + Math.random() * 22,
      swayAmp: 14 + Math.random() * 24,
      swaySpeed: 0.6 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.9,
      flipSpeed: 0.9 + Math.random() * 1.1,
      shade
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  for (let i = 0; i < PETAL_COUNT; i++) petals.push(makePetal(true));
  window.addEventListener("resize", resize);

  let prev = performance.now();
  function animate(now) {
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    const t = now * 0.001;

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      p.y += p.speedY * dt;
      p.rot += p.rotSpeed * dt;
      const drawX = p.x + Math.sin(t * p.swaySpeed + p.phase) * p.swayAmp;
      const tilt = 0.45 + 0.55 * Math.abs(Math.cos(t * p.flipSpeed + p.phase));

      if (p.y > height + 30) {
        petals[i] = makePetal(false);
        continue;
      }

      ctx.save();
      ctx.translate(drawX, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, tilt);

      const grad = ctx.createLinearGradient(0, -p.ry, 0, p.ry);
      grad.addColorStop(0, p.shade.top);
      grad.addColorStop(1, p.shade.bot);
      ctx.fillStyle = grad;

      // Soft organic rose petal shape
      ctx.beginPath();
      ctx.moveTo(0, -p.ry);
      ctx.bezierCurveTo(p.rx * 1.15, -p.ry * 0.55, p.rx * 1.05, p.ry * 0.6, 0, p.ry);
      ctx.bezierCurveTo(-p.rx * 1.05, p.ry * 0.6, -p.rx * 1.15, -p.ry * 0.55, 0, -p.ry);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();

/* ==========================================================================
   3. SOLID SWIPE-TO-SCRATCH RECTANGLE & CONFETTI REVEAL
   ========================================================================== */
(function initScratchCard() {
  const card = document.getElementById("scratch-card");
  const canvas = document.getElementById("scratch-canvas");
  const confettiCanvas = document.getElementById("confetti-canvas");
  if (!card || !canvas) return;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let isDrawing = false;
  let revealed = false;
  let lastPt = null;
  let strokeCount = 0;

  function drawFoil() {
    const rect = card.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = rect.width;
    const h = rect.height;

    // Brushed antique champagne-gold metallic foil
    const foil = ctx.createLinearGradient(0, 0, w, h);
    foil.addColorStop(0, "#EBD392");
    foil.addColorStop(0.28, "#C79E3E");
    foil.addColorStop(0.54, "#F7E6B4");
    foil.addColorStop(0.78, "#BA8F32");
    foil.addColorStop(1, "#EAD292");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = foil;
    ctx.fillRect(0, 0, w, h);

    // Fine brushed shimmer grain
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.08)" : "rgba(60,40,10,0.06)";
      ctx.fillRect(Math.random() * w, Math.random() * h, 18 + Math.random() * 44, 1);
    }

    // Minimal decorative star center accent on the foil
    ctx.fillStyle = "rgba(38, 25, 6, 0.45)";
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦   SCRATCH   ✦", w / 2, h / 2);
  }

  function getPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  function scratchTo(pt) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 42;
    ctx.beginPath();
    if (lastPt) {
      ctx.moveTo(lastPt.x, lastPt.y);
      ctx.lineTo(pt.x, pt.y);
    } else {
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
    }
    ctx.stroke();
    lastPt = pt;

    strokeCount++;
    if (strokeCount % 8 === 0) checkProgress();
  }

  function checkProgress() {
    if (revealed) return;
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const stride = 32; // Fast sampling
    const total = Math.floor(pixels.length / (4 * stride));
    for (let i = 3; i < pixels.length; i += 4 * stride) {
      if (pixels[i] < 128) cleared++;
    }
    if (cleared / total > 0.38) {
      revealed = true;
      canvas.classList.add("is-revealed");
      launchConfetti();
    }
  }

  function launchConfetti() {
    if (!confettiCanvas || prefersReducedMotion) return;
    const cctx = confettiCanvas.getContext("2d");
    const rect = confettiCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    confettiCanvas.width = Math.round(rect.width * dpr);
    confettiCanvas.height = Math.round(rect.height * dpr);
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const hues = ["#F6E2A5", "#D4AF37", "#FFF4D1", "#C63858", "#7DA3F5"];
    const pieces = Array.from({ length: 110 }, () => ({
      x: rect.width / 2 + (Math.random() - 0.5) * 140,
      y: rect.height / 2,
      vx: (Math.random() - 0.5) * 420,
      vy: -140 - Math.random() * 280,
      size: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 9,
      color: hues[Math.floor(Math.random() * hues.length)]
    }));

    const start = performance.now();
    let prev = start;
    function frame(now) {
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;
      const elapsed = now - start;
      cctx.clearRect(0, 0, rect.width, rect.height);

      const alpha = Math.max(0, 1 - elapsed / 2800);
      for (const p of pieces) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 460 * dt;
        p.vx *= 0.99;
        p.rot += p.vrot * dt;

        cctx.save();
        cctx.globalAlpha = alpha;
        cctx.translate(p.x, p.y);
        cctx.rotate(p.rot);
        cctx.fillStyle = p.color;
        cctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.6);
        cctx.restore();
      }

      if (elapsed < 2800) requestAnimationFrame(frame);
      else cctx.clearRect(0, 0, rect.width, rect.height);
    }
    requestAnimationFrame(frame);
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (revealed) return;
    isDrawing = true;
    canvas.setPointerCapture(e.pointerId);
    lastPt = null;
    scratchTo(getPoint(e));
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!isDrawing || revealed) return;
    scratchTo(getPoint(e));
  });

  const endDraw = () => {
    if (!isDrawing) return;
    isDrawing = false;
    lastPt = null;
    checkProgress();
  };

  canvas.addEventListener("pointerup", endDraw);
  canvas.addEventListener("pointercancel", endDraw);

  drawFoil();
  let resizeTimer;
  window.addEventListener("resize", () => {
    if (revealed) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(drawFoil, 180);
  });
})();

/* ==========================================================================
   4. CURVED SCROLL-GROWING TIMELINES (OUR STORY & ORDER OF THE NIGHT)
   ========================================================================== */
(function initCurvedTimelines() {
  const timelines = [...document.querySelectorAll("[data-curved-timeline]")];
  if (!timelines.length) return;

  const instances = timelines.map((container) => {
    const svg = container.querySelector(".timeline-svg");
    const track = container.querySelector(".timeline-track");
    const progress = container.querySelector(".timeline-progress");
    const items = [...container.querySelectorAll(".timeline-item")];
    const dots = items.map((item) => item.querySelector(".timeline-dot"));
    return { container, svg, track, progress, items, dots, length: 0, dotRatios: [] };
  });

  function buildPaths() {
    instances.forEach((inst) => {
      inst.items.forEach((item, index) => {
        const heading = item.querySelector(".timeline-card h3");
        const dot = inst.dots[index];
        if (!heading || !dot) return;

        const headingRect = heading.getBoundingClientRect();
        const dotRect = dot.getBoundingClientRect();
        const currentOffset = Number.parseFloat(dot.style.top) || 0;
        const headingCenter = headingRect.top + headingRect.height / 2;
        const dotCenter = dotRect.top + dotRect.height / 2;
        dot.style.top = `${currentOffset + headingCenter - dotCenter}px`;
      });

      const box = inst.container.getBoundingClientRect();
      const w = box.width;
      const h = box.height;
      inst.svg.setAttribute("viewBox", `0 0 ${w} ${h}`);

      const pts = inst.dots.map((dot) => {
        const r = dot.getBoundingClientRect();
        return {
          x: r.left - box.left + r.width / 2,
          y: r.top - box.top + r.height / 2
        };
      });

      if (pts.length < 2) return;

      const d = pts
        .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
        .join(" ");

      inst.track.setAttribute("d", d);
      inst.progress.setAttribute("d", d);
      inst.length = inst.progress.getTotalLength();
      inst.progress.style.strokeDasharray = `${inst.length}`;

      const startY = pts[0].y;
      const spanY = Math.max(1, pts[pts.length - 1].y - startY);
      inst.dotRatios = pts.map((p) => (p.y - startY) / spanY);
    });

    updateScroll();
  }

  instances.forEach((inst) => {
    inst.items.forEach((item) => {
      item.addEventListener("transitionend", (event) => {
        if (event.target === item && event.propertyName === "transform") buildPaths();
      });
    });
  });

  function updateScroll() {
    const triggerY = window.innerHeight * 0.62;
    instances.forEach((inst) => {
      if (!inst.length) return;
      const firstRect = inst.dots[0].getBoundingClientRect();
      const lastRect = inst.dots[inst.dots.length - 1].getBoundingClientRect();
      const startY = firstRect.top + firstRect.height / 2;
      const endY = lastRect.top + lastRect.height / 2;
      const ratio = Math.max(0, Math.min(1, (triggerY - startY) / Math.max(1, endY - startY)));

      inst.progress.style.strokeDashoffset = `${inst.length * (1 - ratio)}`;
      inst.items.forEach((item, idx) => {
        item.classList.toggle("is-reached", ratio >= (inst.dotRatios[idx] || 0) - 0.03);
      });
    });
  }

  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateScroll();
      ticking = false;
    });
  }, { passive: true });

  window.addEventListener("resize", buildPaths);
  window.addEventListener("load", buildPaths);
  buildPaths();
})();

/* ==========================================================================
   5. CAPTURED MOMENTS COVERFLOW CAROUSEL
   ========================================================================== */
(function initCoverflow() {
  const stage = document.getElementById("coverflow-stage");
  const dotsWrap = document.getElementById("coverflow-dots");
  const prevBtn = document.getElementById("gallery-prev");
  const nextBtn = document.getElementById("gallery-next");
  if (!stage) return;

  const slides = [...stage.querySelectorAll(".coverflow-slide")];
  let active = Math.floor(slides.length / 2);

  slides.forEach((_, idx) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "coverflow-dot";
    dot.setAttribute("aria-label", `View photo ${idx + 1}`);
    dot.addEventListener("click", () => goTo(idx));
    dotsWrap.appendChild(dot);
  });

  const dots = [...dotsWrap.querySelectorAll(".coverflow-dot")];

  function render() {
    const total = slides.length;
    const isNarrow = window.innerWidth < 600;
    const offsetStep = isNarrow ? 58 : 72;

    slides.forEach((slide, idx) => {
      let diff = idx - active;
      if (diff > total / 2) diff -= total;
      if (diff < -total / 2) diff += total;

      const abs = Math.abs(diff);
      const scale = abs === 0 ? 1 : abs === 1 ? 0.8 : 0.64;
      const translateX = diff * offsetStep;
      const rotateY = diff * -16;
      const opacity = abs === 0 ? 1 : abs === 1 ? 0.55 : 0.18;
      const blur = abs === 0 ? 0 : abs === 1 ? 1.5 : 3;

      slide.style.transform = `translate(-50%, -50%) translateX(${translateX}%) scale(${scale}) rotateY(${rotateY}deg)`;
      slide.style.opacity = opacity;
      slide.style.filter = `blur(${blur}px)`;
      slide.style.zIndex = String(10 - abs);
      slide.classList.toggle("is-active", abs === 0);
    });

    dots.forEach((dot, idx) => dot.classList.toggle("is-active", idx === active));
  }

  function goTo(idx) {
    active = (idx + slides.length) % slides.length;
    render();
  }

  slides.forEach((slide, idx) => slide.addEventListener("click", () => goTo(idx)));
  prevBtn.addEventListener("click", () => goTo(active - 1));
  nextBtn.addEventListener("click", () => goTo(active + 1));

  // Touch swipe support
  let startX = null;
  stage.addEventListener("pointerdown", (e) => { startX = e.clientX; });
  stage.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const delta = e.clientX - startX;
    if (Math.abs(delta) > 40) goTo(delta < 0 ? active + 1 : active - 1);
    startX = null;
  });

  window.addEventListener("resize", render);
  render();
})();

/* ==========================================================================
   6. RSVP & FUN QUESTIONNAIRE FORM
   ========================================================================== */
(function initRSVP() {
  const form = document.getElementById("rsvp-form");
  const confirmation = document.getElementById("rsvp-confirmation");
  const recap = document.getElementById("rsvp-recap");
  const statusEl = document.getElementById("rsvp-status");
  const editBtn = document.getElementById("rsvp-edit-btn");
  const eventsFieldset = document.getElementById("events-fieldset");
  if (!form) return;

  const attendanceInputs = form.querySelectorAll('input[name="attendance"]');
  function syncEventsVisibility() {
    const val = form.querySelector('input[name="attendance"]:checked')?.value;
    eventsFieldset.hidden = val === "No";
  }
  attendanceInputs.forEach((r) => r.addEventListener("change", syncEventsVisibility));
  syncEventsVisibility();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    statusEl.textContent = "";

    const nameInput = form.querySelector('input[name="guestName"]');
    if (!nameInput.value.trim()) {
      statusEl.textContent = "Please enter your name before submitting.";
      nameInput.focus();
      return;
    }

    const fd = new FormData(form);
    const payload = {
      type: "rsvp",
      guestName: fd.get("guestName").trim(),
      attendance: fd.get("attendance"),
      eventsAttending: fd.getAll("eventsAttending"),
      danceSong: (fd.get("danceSong") || "").trim(),
      weddingVibe: fd.get("weddingVibe") || "",
      firstToCry: fd.get("firstToCry") || "",
      marriageAdvice: (fd.get("marriageAdvice") || "").trim(),
      submittedAt: new Date().toISOString()
    };

    const btn = form.querySelector('button[type="submit"]');
    const btnText = btn.querySelector(".btn-text");
    btn.disabled = true;
    btnText.textContent = "Sending...";

    try {
      const savedToSheet = await saveToGoogleSheet(payload);

      const eventSummary = payload.attendance === "Yes" && payload.eventsAttending.length
        ? ` for ${payload.eventsAttending.join(", ")}`
        : "";
      recap.textContent = payload.attendance === "Yes"
        ? `Thank you, ${payload.guestName}! We have noted your attendance${eventSummary} and cannot wait to celebrate with you.`
        : `Thank you for letting us know, ${payload.guestName}. You will be missed and warmly thought of on our wedding day.`;
      if (!savedToSheet) {
        recap.textContent += " Demo mode: this response has not been saved to the shared sheet.";
      }

      form.hidden = true;
      confirmation.hidden = false;
    } catch (err) {
      console.error("RSVP error:", err);
      statusEl.textContent = "Something went wrong while sending. Please try again.";
    } finally {
      btn.disabled = false;
      btnText.textContent = "Send RSVP";
    }
  });

  editBtn.addEventListener("click", () => {
    form.reset();
    syncEventsVisibility();
    confirmation.hidden = true;
    form.hidden = false;
  });
})();

/* ==========================================================================
   7. LANTERN WISHES SKY (EMPTY BY DEFAULT, REFERENCE SILHOUETTE + NAME PILL)
   ========================================================================== */
(function initLanternSky() {
  const skyBox = document.getElementById("lantern-sky-box");
  const canvas = document.getElementById("lantern-canvas");
  const emptyPrompt = document.getElementById("sky-empty-prompt");
  const popover = document.getElementById("wish-popover");
  const popoverText = document.getElementById("wish-popover-text");
  const popoverAuthor = document.getElementById("wish-popover-author");
  const popoverClose = document.getElementById("wish-close");
  const form = document.getElementById("lantern-form");
  const countNote = document.getElementById("lantern-count-note");
  const statusEl = document.getElementById("lantern-status");

  if (!canvas || !form) return;
  const ctx = canvas.getContext("2d");

  const STORAGE_KEY = "apoorva_rishabh_wish_lanterns_v1";

  // 5 distinct, vivid lantern palettes matching the reference glowing silhouette
  const THEMES = {
    amber:    { top: "#FFD54F", mid: "#E28E1C", bot: "#6E3009", glow: "rgba(255, 178, 56, 0.42)",  pill: "rgba(92, 54, 16, 0.72)",  text: "#FCE5B2" },
    ruby:     { top: "#FF4D79", mid: "#C81E4B", bot: "#540C24", glow: "rgba(244, 63, 108, 0.42)",  pill: "rgba(92, 18, 42, 0.72)",  text: "#FFD0DC" },
    violet:   { top: "#C084FC", mid: "#7E3AF2", bot: "#35146B", glow: "rgba(168, 85, 247, 0.42)",  pill: "rgba(62, 26, 104, 0.72)", text: "#E8D5FF" },
    sapphire: { top: "#56CCF2", mid: "#1D78D8", bot: "#0B2C66", glow: "rgba(56, 189, 248, 0.40)",  pill: "rgba(18, 52, 98, 0.72)",  text: "#D2F1FF" },
    emerald:  { top: "#4ADE80", mid: "#109B64", bot: "#083D2C", glow: "rgba(52, 211, 153, 0.40)",  pill: "rgba(14, 68, 50, 0.72)",  text: "#D2FBE8" }
  };

  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];
  let lanterns = [];
  let sheetSyncSequence = 0;
  let sheetLoadFailed = false;

  function generateStars() {
    stars = Array.from({ length: 130 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.6 + Math.random() * 1.4,
      warm: Math.random() < 0.35,
      twinkle: 0.8 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      bokeh: Math.random() < 0.08
    }));
  }

  function resize() {
    const rect = skyBox.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    generateStars();
  }

  function createLanternObject(wish, isFreshRelease) {
    // All lanterns have the same fixed size
    const scale = 1.0;
    
    // Calculate how many lanterns we have to distribute them across columns
    const lanternIndex = lanterns.length;
    const columnsAvailable = Math.floor((width - 108) / 120); // Each column needs at least 120px
    const safeColumns = Math.max(2, columnsAvailable);
    const columnIndex = lanternIndex % safeColumns;
    const columnWidth = (width - 108) / safeColumns;
    
    return {
      id: wish.id,
      name: wish.name,
      message: wish.message,
      color: THEMES[wish.color] ? wish.color : "amber",
      baseX: 54 + columnIndex * columnWidth + columnWidth * 0.5, // Center within column
      x: 0,
      y: isFreshRelease ? height + 54 : Math.random() * (height + 80),
      scale,
      speedY: 18 + Math.random() * 13,
      swayAmp: 8 + Math.random() * 10, // Reduced sway to prevent overlap
      swaySpeed: 0.45 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      flameBoost: isFreshRelease ? 1.0 : 0.25,
      // New random path parameters for unique movement
      waveFreq1: 0.3 + Math.random() * 0.5,
      waveFreq2: 0.15 + Math.random() * 0.4,
      waveAmp1: 6 + Math.random() * 8, // Reduced wave amp to prevent overlap
      waveAmp2: 4 + Math.random() * 6, // Reduced wave amp to prevent overlap
      driftDirection: Math.random() > 0.5 ? 1 : -1,
      driftAmount: 10 + Math.random() * 15 // Reduced drift to prevent overlap
    };
  }

  function updateUIState() {
    emptyPrompt.classList.toggle("is-hidden", lanterns.length > 0);
    countNote.textContent = `${lanterns.length} ${lanterns.length === 1 ? "lantern" : "lanterns"} glowing in the sky`;
  }

  async function syncLanternsFromSheet() {
    const sequence = ++sheetSyncSequence;
    try {
      const wishes = await loadWishesFromGoogleSheet();
      if (sequence !== sheetSyncSequence) return;

      lanterns = wishes.map((wish) => createLanternObject(wish, false));
      updateUIState();
      if (sheetLoadFailed) statusEl.textContent = "";
      sheetLoadFailed = false;
    } catch (error) {
      if (sequence !== sheetSyncSequence) return;
      console.error("Wish sync error:", error);
      statusEl.textContent = "We couldn't load wishes from the shared sheet. Please try again later.";
      sheetLoadFailed = true;
    }
  }

  function loadSavedLanterns() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (Array.isArray(saved)) {
        lanterns = saved.map((w) => createLanternObject(w, false));
      }
    } catch (_) {
      lanterns = [];
    }
    updateUIState();
  }

  function saveLanterns() {
    try {
      const compact = lanterns.map(({ id, name, message, color }) => ({ id, name, message, color }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch (_) {}
  }

  function drawRoundedRect(x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function drawLantern(l, t) {
    const theme = THEMES[l.color];
    const w = 34 * l.scale;
    const h = 44 * l.scale;
    const flicker = 0.92 + 0.08 * Math.sin(t * 9.5 + l.phase) + 0.05 * Math.cos(t * 15 + l.phase);

    ctx.save();
    ctx.translate(l.x, l.y);

    // 1. Wide Ambient Radial Halo (matching reference soft outer aura)
    const haloRadius = (66 + l.flameBoost * 24) * l.scale * flicker;
    const halo = ctx.createRadialGradient(0, 4, 2, 0, 4, haloRadius);
    halo.addColorStop(0, theme.glow);
    if (l.flameBoost > 0.28) {
      halo.addColorStop(0.32, `rgba(255, 148, 42, ${(0.34 * l.flameBoost).toFixed(2)})`);
    }
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 4, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // 2. Smooth Rounded-Shoulder, Gently Tapered Lantern Silhouette
    ctx.beginPath();
    ctx.moveTo(-w * 0.48, -h * 0.32);
    ctx.quadraticCurveTo(-w * 0.50, -h * 0.52, 0, -h * 0.54);
    ctx.quadraticCurveTo(w * 0.50, -h * 0.52, w * 0.48, -h * 0.32);
    ctx.bezierCurveTo(w * 0.47, h * 0.06, w * 0.34, h * 0.34, w * 0.22, h * 0.46);
    ctx.quadraticCurveTo(0, h * 0.52, -w * 0.22, h * 0.46);
    ctx.bezierCurveTo(-w * 0.34, h * 0.34, -w * 0.47, h * 0.06, -w * 0.48, -h * 0.32);
    ctx.closePath();

    const bodyGrad = ctx.createLinearGradient(0, -h * 0.54, 0, h * 0.50);
    bodyGrad.addColorStop(0, theme.top);
    bodyGrad.addColorStop(0.58, theme.mid);
    bodyGrad.addColorStop(1, theme.bot);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Fiery inner upward warmth from the burner (stronger during release)
    const innerFlame = ctx.createRadialGradient(0, h * 0.36, 1, 0, h * 0.14, h * 0.65);
    innerFlame.addColorStop(0, `rgba(255, 236, 175, ${(0.72 + l.flameBoost * 0.25).toFixed(2)})`);
    innerFlame.addColorStop(0.42, `rgba(255, 146, 48, ${(0.34 + l.flameBoost * 0.38).toFixed(2)})`);
    innerFlame.addColorStop(1, "rgba(255, 110, 20, 0)");
    ctx.fillStyle = innerFlame;
    ctx.fill();

    // Subtle glowing edge rim
    ctx.strokeStyle = "rgba(255, 240, 210, 0.26)";
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // 3. Bright Warm Circular Flame Core at the Bottom Rim
    const coreR = 5.4 * l.scale * flicker;
    const coreGrad = ctx.createRadialGradient(0, h * 0.41, 0.5, 0, h * 0.41, coreR * 1.9);
    coreGrad.addColorStop(0, "#FFFDF4");
    coreGrad.addColorStop(0.45, "#FFD078");
    coreGrad.addColorStop(0.78, "rgba(255, 130, 35, 0.55)");
    coreGrad.addColorStop(1, "rgba(255, 110, 20, 0)");
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, h * 0.41, coreR * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright flame orb
    ctx.fillStyle = "rgba(255, 244, 224, 0.92)";
    ctx.beginPath();
    ctx.arc(0, h * 0.41, coreR * 0.78, 0, Math.PI * 2);
    ctx.fill();

    // 4. Wisher Full Name Pill Directly Underneath the Floating Lantern
    const label = l.name;
    ctx.font = `500 ${Math.round(11 * Math.max(0.92, l.scale))}px "Cormorant Garamond", Georgia, serif`;
    const metrics = ctx.measureText(label);
    const padX = 10;
    const pillW = Math.max(36, metrics.width + padX * 2);
    const pillH = 20;
    const pillY = h * 0.54 + 8;

    drawRoundedRect(-pillW / 2, pillY, pillW, pillH, 999);
    ctx.fillStyle = theme.pill;
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 240, 205, 0.16)";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.fillStyle = theme.text;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 0, pillY + pillH / 2 + 0.5);

    ctx.restore();
  }

  let prev = performance.now();
  function animate(now) {
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    const t = now * 0.001;

    ctx.clearRect(0, 0, width, height);

    // Draw twinkling stars & soft warm bokeh
    for (const s of stars) {
      const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.twinkle + s.phase));
      if (s.bokeh) {
        const bg = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 5.5);
        bg.addColorStop(0, `rgba(245, 198, 112, ${(alpha * 0.32).toFixed(2)})`);
        bg.addColorStop(1, "rgba(245, 198, 112, 0)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = s.warm
          ? `rgba(248, 224, 168, ${alpha.toFixed(2)})`
          : `rgba(220, 232, 255, ${(alpha * 0.78).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Update & render floating lanterns: rise from bottom, go off top, re-enter from bottom
    for (const l of lanterns) {
      if (!prefersReducedMotion) {
        l.y -= l.speedY * dt;
        l.flameBoost = Math.max(0.25, l.flameBoost - dt * 0.14);
        // Complete journey: starts below, rises off the top, then re-enters from below
        if (l.y < -150) {
          l.y = height + 150;
          l.baseX = 54 + Math.random() * Math.max(80, width - 108);
          l.flameBoost = 0.75; // Subtle fresh warm flame glow on re-entry
          // Regenerate random path parameters for variety
          l.waveFreq1 = 0.3 + Math.random() * 0.5;
          l.waveFreq2 = 0.15 + Math.random() * 0.4;
          l.waveAmp1 = 8 + Math.random() * 12;
          l.waveAmp2 = 6 + Math.random() * 10;
          l.driftDirection = Math.random() > 0.5 ? 1 : -1;
          l.driftAmount = 15 + Math.random() * 25;
        }
      }
      // Create unique random path using multiple sine waves at different frequencies
      l.x = l.baseX + 
            Math.sin(t * l.waveFreq1 + l.phase) * l.waveAmp1 + 
            Math.sin(t * l.waveFreq2 + l.phase * 0.7) * l.waveAmp2 +
            Math.sin(t * 0.25 + l.phase * 1.3) * l.driftAmount * l.driftDirection * 0.3;
      drawLantern(l, t);
    }

    requestAnimationFrame(animate);
  }

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    for (let i = lanterns.length - 1; i >= 0; i--) {
      const l = lanterns[i];
      if (Math.hypot(cx - l.x, cy - l.y) <= 44 * l.scale) {
        popoverText.textContent = `“${l.message}”`;
        popoverAuthor.textContent = `— ${l.name}`;
        popover.hidden = false;
        return;
      }
    }
    popover.hidden = true;
  });

  popoverClose.addEventListener("click", () => { popover.hidden = true; });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = String(fd.get("wisherName") || "").trim();
    const message = String(fd.get("wishMessage") || "").trim();
    const color = fd.get("lanternColor") || "amber";
    if (!name || !message) return;

    const newWish = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      message,
      color,
      submittedAt: new Date().toISOString()
    };

    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    statusEl.textContent = "";

    try {
      const savedToSheet = await saveToGoogleSheet({ ...newWish, type: "wish" });
      lanterns.push(createLanternObject(newWish, true));
      if (!savedToSheet) saveLanterns();
      updateUIState();

      popoverText.textContent = `“${message}”`;
      popoverAuthor.textContent = `— ${name}`;
      popover.hidden = false;
      form.reset();
      statusEl.textContent = savedToSheet
        ? "Your wish was sent to the shared sheet."
        : "Demo mode: your wish is only saved in this browser, not the shared sheet.";
      if (savedToSheet) syncLanternsFromSheet();
      skyBox.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "nearest" });
    } catch (error) {
      console.error("Wish submission error:", error);
      statusEl.textContent = "We couldn't send your wish. Please try again.";
    } finally {
      submitButton.disabled = false;
    }
  });

  resize();
  if (GOOGLE_APPS_SCRIPT_URL) {
    syncLanternsFromSheet();
    window.setInterval(syncLanternsFromSheet, 30000);
  } else {
    loadSavedLanterns();
  }
  window.addEventListener("resize", resize);
  requestAnimationFrame(animate);
})();

/* ==========================================================================
   8. LIVE COUNTDOWN TO 11 FEBRUARY, 2027
   ========================================================================== */
(function initCountdown() {
  const target = new Date(WEDDING_DATE_ISO).getTime();
  const units = {
    days: document.querySelector('[data-unit="days"]'),
    hours: document.querySelector('[data-unit="hours"]'),
    minutes: document.querySelector('[data-unit="minutes"]'),
    seconds: document.querySelector('[data-unit="seconds"]')
  };
  if (!units.days) return;

  function tick() {
    const diff = Math.max(0, target - Date.now());
    const sec = Math.floor(diff / 1000);
    units.days.textContent = String(Math.floor(sec / 86400)).padStart(2, "0");
    units.hours.textContent = String(Math.floor((sec % 86400) / 3600)).padStart(2, "0");
    units.minutes.textContent = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    units.seconds.textContent = String(sec % 60).padStart(2, "0");
  }

  tick();
  setInterval(tick, 1000);
})();

/* ==========================================================================
   9. SCROLL REVEAL OBSERVER
   ========================================================================== */
(function initRevealObserver() {
  const nodes = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || prefersReducedMotion) {
    nodes.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const io = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.14, rootMargin: "0px 0px -30px 0px" });

  nodes.forEach((el) => io.observe(el));
})();