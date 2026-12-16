/* ==========================================================================
   Rishabh & Apoorva — Interactive Wedding Invitation Logic
   ========================================================================== */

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
   6. LIVE COUNTDOWN TO 11 FEBRUARY, 2027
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
   7. SCROLL REVEAL OBSERVER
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
