(() => {
  "use strict";

  const openButton = document.getElementById("openLetter");
  const openingScreen = document.getElementById("openingScreen");
  const letterScreen = document.getElementById("letterScreen");
  if (!openButton || !openingScreen || !letterScreen) return;

  const extensions = ["jpg", "jpeg", "png", "webp", "JPG", "JPEG", "PNG", "WEBP"];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Find 1.* and 2.* in the same folder as index.html.
  document.querySelectorAll("img[data-photo]").forEach((img) => {
    const number = img.dataset.photo;
    const frame = img.closest(".photo-frame");
    let index = 0;

    const tryNext = () => {
      if (index >= extensions.length) {
        img.removeAttribute("src");
        return;
      }
      img.src = `${number}.${extensions[index++]}`;
    };

    img.addEventListener("load", () => frame?.classList.add("has-image"), { once: true });
    img.addEventListener("error", tryNext);
    tryNext();
  });

  const revealItems = () => {
    const items = [...letterScreen.querySelectorAll("[data-reveal]")];
    if (reducedMotion || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-revealed"));
      return;
    }

    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        currentObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });

    items.forEach((item, index) => {
      item.style.transitionDelay = `${Math.min(index * 110, 440)}ms`;
      observer.observe(item);
    });
  };

  // Full-screen canvas meteors: random position, speed, size and color, with a stardust trail
  const startMeteors = () => {
    if (reducedMotion) return null;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    canvas.className = "meteor-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.insertBefore(canvas, document.querySelector(".page-shell"));

    let w = 0, h = 0, last = performance.now(), wait = 0.2, frame = 0;
    const meteors = [], dust = [];
    const colors = ["155,85,200", "224,80,155", "240,165,75", "120,105,215"];
    const rand = (a, b) => a + Math.random() * (b - a);
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const spawn = (delay = 0) => {
      const angle = rand(0.5, 0.64), speed = rand(380, 700), depth = rand(0.55, 1.15);
      meteors.push({
        x: rand(w * 0.25, w * 1.25), y: rand(-h * 0.12, h * 0.45),
        vx: -Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        age: -delay, life: rand(0.9, 1.6), len: rand(110, 230) * depth, size: 2.4 * depth,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    };
    const sparkle = (x, y, r, color, alpha) => {
      ctx.fillStyle = `rgba(${color},${alpha})`;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r);
      ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r);
      ctx.fill();
    };
    const draw = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, w, h);
      if ((wait -= dt) <= 0) { spawn(); wait = rand(0.5, 1.4); }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        if ((m.age += dt) < 0) continue;
        if (m.age > m.life) { meteors.splice(i, 1); continue; }
        m.x += m.vx * dt; m.y += m.vy * dt;
        const alpha = Math.sin(Math.PI * m.age / m.life);
        const speed = Math.hypot(m.vx, m.vy), ux = m.vx / speed, uy = m.vy / speed;
        const len = m.len * Math.min(1, m.age * 3.5);
        const tx = m.x - ux * len, ty = m.y - uy * len;
        const tail = ctx.createLinearGradient(m.x, m.y, tx, ty);
        tail.addColorStop(0, `rgba(255,255,255,${alpha})`);
        tail.addColorStop(0.18, `rgba(${m.color},${alpha * 0.9})`);
        tail.addColorStop(1, `rgba(${m.color},0)`);
        ctx.fillStyle = tail;
        ctx.shadowColor = `rgba(${m.color},${alpha})`;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(m.x - uy * m.size, m.y + ux * m.size);
        ctx.lineTo(tx, ty);
        ctx.lineTo(m.x + uy * m.size, m.y - ux * m.size);
        ctx.arc(m.x, m.y, m.size, Math.atan2(uy, ux) - Math.PI / 2, Math.atan2(uy, ux) + Math.PI / 2);
        ctx.fill();
        sparkle(m.x, m.y, m.size * 4.5, "255,255,255", alpha);
        ctx.shadowBlur = 0;
        if (Math.random() < dt * 28) {
          dust.push({ x: m.x + rand(-4, 4), y: m.y + rand(-4, 4), r: rand(1.5, 4), age: 0, color: m.color });
        }
      }
      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i];
        if ((d.age += dt) > 0.9) { dust.splice(i, 1); continue; }
        d.y += 18 * dt;
        sparkle(d.x, d.y, d.r, d.color, 1 - d.age / 0.9);
      }
      frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    frame = requestAnimationFrame(draw);
    return {
      shower: () => { for (let i = 0; i < 14; i++) spawn(i * 0.13); },
      stop: () => {
        canvas.style.opacity = "0";
        setTimeout(() => {
          cancelAnimationFrame(frame);
          window.removeEventListener("resize", resize);
          canvas.remove();
        }, 1500);
      }
    };
  };
  const meteorSky = startMeteors();

  // Sparkles and hearts burst from the wax seal
  const burst = () => {
    const scene = openButton.querySelector(".envelope-scene");
    if (reducedMotion || !scene?.animate) return;
    for (let i = 0; i < 22; i++) {
      const bit = document.createElement("span");
      bit.className = "spark";
      bit.textContent = ["✦", "♡", "✧", "•"][i % 4];
      bit.style.color = ["#d45198", "#9b55c8", "#f0a54b"][i % 3];
      bit.style.fontSize = `${10 + Math.random() * 14}px`;
      scene.appendChild(bit);
      const angle = (i / 22) * Math.PI * 2, far = 70 + Math.random() * 100;
      const x = Math.cos(angle) * far, y = Math.sin(angle) * far;
      bit.animate([
        { transform: "translate(-50%,-50%) scale(.2)", opacity: 1 },
        { transform: `translate(${x}px,${y}px) scale(1.2) rotate(90deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${x * 1.15}px,${y + 40}px) scale(.3) rotate(160deg)`, opacity: 0 }
      ], { duration: 1100 + Math.random() * 400, easing: "cubic-bezier(.15,.7,.3,1)", fill: "both" })
        .onfinish = () => bit.remove();
    }
  };

  let hasOpened = false;
  openButton.addEventListener("click", () => {
    if (hasOpened) return;
    hasOpened = true;
    openButton.disabled = true;
    openButton.setAttribute("aria-expanded", "true");
    openingScreen.classList.add("go-open");
    meteorSky?.shower();

    const step = (ms, fn) => window.setTimeout(fn, ms);
    const add = (name) => () => openingScreen.classList.add(name);
    step(180, add("go-seal"));
    step(500, burst);
    step(750, add("go-flap"));
    step(1500, add("go-letter"));
    step(3750, add("go-out"));
    step(4350, () => {
      openingScreen.hidden = true;
      letterScreen.hidden = false;
      window.scrollTo(0, 0);
      meteorSky?.stop();
      revealItems();
      requestAnimationFrame(() => requestAnimationFrame(() => letterScreen.classList.add("is-visible")));
      const title = document.getElementById("letterTitle");
      title?.setAttribute("tabindex", "-1");
      title?.focus({ preventScroll: true });
    });
  });
})();

// Tap sparkles, New Year countdown and fireworks
(() => {
  "use strict";

  const screen = document.getElementById("openingScreen");
  const button = document.getElementById("openLetter");
  if (!screen || !button) return;

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const colors = ["#d45198", "#9b55c8", "#f0a54b", "#6f78d6", "#e8b93e"];
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = () => colors[Math.floor(Math.random() * colors.length)];

  const canvas = document.createElement("canvas");
  canvas.className = "fx-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  let bits = [], frame = 0, last = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  const draw = (now) => {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
    last = now;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    bits = bits.filter((p) => (p.age += dt) < p.life);
    bits.forEach((p) => {
      const slow = Math.pow(p.drag, dt * 60);
      p.vx *= slow;
      p.vy = p.vy * slow + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const fade = 1 - p.age / p.life;
      const r = p.size * (0.5 + fade * 0.5);
      ctx.globalAlpha = Math.min(1, fade * 1.8);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r);
      [[r, 0], [0, r], [-r, 0], [0, -r]].forEach(([dx, dy]) => ctx.quadraticCurveTo(p.x, p.y, p.x + dx, p.y + dy));
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    frame = bits.length ? requestAnimationFrame(draw) : 0;
  };

  const emit = (x, y, count, speed, options) => {
    if (calm || !ctx) return;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rand(-0.15, 0.15);
      const v = speed * rand(0.45, 1);
      bits.push({
        x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, age: 0,
        life: rand(...options.life), size: rand(...options.size),
        color: options.color || pick(), gravity: options.gravity, drag: options.drag
      });
    }
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  };

  // Sparkles on tap (not while scrolling)
  let start = null;
  document.addEventListener("pointerdown", (e) => { start = [e.clientX, e.clientY]; });
  document.addEventListener("pointerup", (e) => {
    if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10) return;
    emit(e.clientX, e.clientY, 9, 150, { life: [0.5, 0.9], size: [4, 10], gravity: 90, drag: 0.94 });
  });

  const firework = () => {
    const x = window.innerWidth * rand(0.15, 0.85);
    const y = window.innerHeight * rand(0.12, 0.5);
    const color = pick();
    const reach = Math.min(window.innerWidth, 700) * 0.55;
    emit(x, y, 46, reach, { life: [1.2, 1.9], size: [4, 8], gravity: 80, drag: 0.955, color });
    emit(x, y, 18, reach * 0.5, { life: [0.9, 1.4], size: [3, 6], gravity: 60, drag: 0.95 });
  };

  // Countdown: ?preview=10 tries it with a 10 second countdown
  const preview = Number(new URLSearchParams(location.search).get("preview"));
  const target = preview > 0 ? Date.now() + preview * 1000 : new Date(2027, 0, 1).getTime();
  if (Date.now() >= target) return;

  const box = document.createElement("div");
  box.className = "countdown";
  box.innerHTML = '<p class="countdown-title">Your letter opens in</p><div class="countdown-clock" role="timer">' +
    ["hours", "minutes", "seconds"].map((unit) => `<div><b>00</b><span>${unit}</span></div>`).join("") +
    '</div><p class="countdown-note">See you at midnight ✦</p>';
  button.before(box);
  screen.classList.add("counting");
  button.disabled = true;
  const numbers = box.querySelectorAll("b");
  let timer = 0;

  const celebrate = () => {
    box.classList.add("is-done");
    box.innerHTML = '<p class="countdown-cheer" role="status">Happy New Year<strong>2027</strong></p>';
    for (let i = 0; i < 11; i++) window.setTimeout(firework, i * 380);
    window.setTimeout(() => {
      box.remove();
      screen.classList.remove("counting");
      screen.classList.add("unlocked");
      button.disabled = false;
    }, 4800);
  };

  const tick = () => {
    const left = Math.max(0, Math.ceil((target - Date.now()) / 1000));
    [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60]
      .forEach((value, i) => { numbers[i].textContent = String(value).padStart(2, "0"); });
    box.classList.toggle("is-final", left <= 10);
    if (!left) {
      window.clearInterval(timer);
      celebrate();
    }
  };
  timer = window.setInterval(tick, 250);
  tick();
})();
