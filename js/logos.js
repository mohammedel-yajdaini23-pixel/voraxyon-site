/* ===== LOGO LIGHT LAYER — per-game particles + bloom + glint + ambient ===== */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const THEMES = {
    KANDISHA:  { kind: "ember",    n: 38, cols: ["#ff7a3a", "#ffb070", "#ff3d2e"] },
    PROPTOUR:  { kind: "confetti", n: 34, cols: ["#ff3d7f", "#ffffff", "#7a5cff", "#31e0c4", "#ffd23c", "#4aa8ff"] },
    MOSQUITO:  { kind: "buzz",     n: 26, cols: ["#7affb0", "#3cd070", "#d8ffe6"] },
    CLASSROOM: { kind: "chalk",    n: 46, cols: ["#e6f0ff", "#bcd6ff", "#ffffff"] },
    CRUMB:     { kind: "crumb",    n: 30, cols: ["#ffd9a0", "#e8b47d", "#fff1cf"] },
    MURIM:     { kind: "rain",     n: 60, cols: ["#cfe0ff", "#ff4a4a", "#ffb070"] }
  };
  const themeOf = t => THEMES[Object.keys(THEMES).find(k => t.toUpperCase().includes(k))] || THEMES.KANDISHA;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];

  function spawn(T, w, h, init) {
    const p = { x: rnd(0, w), y: rnd(0, h), r: rnd(1, 3), c: pick(T.cols), a: rnd(.4, 1), t: rnd(0, 6.28), rot: rnd(0, 6.28), vr: rnd(-.04, .04), vx: 0, vy: 0 };
    switch (T.kind) {
      case "ember":    p.y = init ? p.y : h + 10; p.vy = -rnd(.3, 1.1); p.vx = rnd(-.2, .2); p.r = rnd(.8, 2.6); break;
      case "confetti": p.y = init ? p.y : -12; p.vy = rnd(.35, 1); p.vx = rnd(-.3, .3); p.r = rnd(3, 7); break;
      case "buzz":     p.vx = rnd(-1.2, 1.2); p.vy = rnd(-1.2, 1.2); p.r = rnd(1, 2.4); p.trail = []; break;
      case "chalk":    p.vy = rnd(.05, .25); p.vx = rnd(-.12, .12); p.r = rnd(.8, 2.8); break;
      case "crumb":    p.y = init ? p.y : -10; p.vy = rnd(.3, .9); p.vx = rnd(-.2, .2); p.r = rnd(2, 5); break;
      case "rain":     if (Math.random() < .7) { p.k = "rain"; p.x = rnd(0, w * 1.2); p.y = init ? p.y : -20; p.vy = rnd(7, 13); p.vx = -p.vy * .12; p.r = rnd(14, 34); }
                       else { p.k = "spark"; p.x = rnd(w * .25, w * .75); p.y = init ? p.y : h * .6; p.vy = -rnd(.3, 1); p.vx = rnd(-.4, .4); p.r = rnd(.8, 2.2); } break;
    }
    return p;
  }
  function step(T, p, w, h, dt) {
    p.t += dt * .05; p.rot += p.vr;
    switch (T.kind) {
      case "buzz":
        p.vx += rnd(-.35, .35); p.vy += rnd(-.35, .35); p.vx *= .94; p.vy *= .94;
        p.trail.push([p.x, p.y]); if (p.trail.length > 9) p.trail.shift(); break;
      case "ember": case "crumb": case "confetti": case "chalk": p.x += Math.sin(p.t) * .35; break;
    }
    p.x += p.vx * dt * .6; p.y += p.vy * dt * .6;
    const out = p.x < -40 || p.x > w + 40 || p.y < -40 || p.y > h + 40;
    if (out) { if (T.kind === "buzz") { p.x = rnd(0, w); p.y = rnd(0, h); p.trail = []; } else Object.assign(p, spawn(T, w, h, false)); }
  }
  function draw(c, T, p) {
    c.globalAlpha = p.a; c.fillStyle = p.c; c.strokeStyle = p.c;
    switch (T.kind) {
      case "confetti": c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.r, -p.r * .35, p.r * 2, p.r * .7); c.restore(); break;
      case "crumb": c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.beginPath(); c.moveTo(-p.r, 0); c.lineTo(0, -p.r * .8); c.lineTo(p.r, -p.r * .1); c.lineTo(p.r * .4, p.r * .8); c.lineTo(-p.r * .6, p.r * .6); c.closePath(); c.fill(); c.restore(); break;
      case "buzz":
        c.lineWidth = 1; c.beginPath(); p.trail.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.globalAlpha = p.a * .5; c.stroke();
        c.globalAlpha = p.a; c.shadowBlur = 8; c.shadowColor = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.28); c.fill(); c.shadowBlur = 0; break;
      case "rain":
        if (p.k === "rain") { c.lineWidth = 1; c.globalAlpha = p.a * .22; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.vx * 2.6, p.y - p.r); c.stroke(); break; }
        /* fall through */
      default:
        c.shadowBlur = T.kind === "ember" ? 12 : 4; c.shadowColor = p.c;
        c.globalAlpha = p.a * (T.kind === "ember" ? .6 + .4 * Math.sin(p.t * 6) : 1);
        c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.28); c.fill(); c.shadowBlur = 0;
    }
  }

  const live = new Set();
  let last = 0, raf = 0;
  function loop(ts) {
    const dt = Math.min(2.2, (ts - last) / 16.7 || 1); last = ts;
    live.forEach(o => {
      const { c, cv, T, ps } = o; c.clearRect(0, 0, cv.width, cv.height);
      ps.forEach(p => { step(T, p, cv.width / o.dpr, cv.height / o.dpr, dt); draw(c, T, p); });
    });
    raf = live.size ? requestAnimationFrame(loop) : 0;
  }

  function mount(media, idx) {
    if (media.dataset.lx) return; media.dataset.lx = "1";
    const spread = media.closest(".or-spread"), title = spread?.querySelector("h3")?.textContent || "";
    const logo = media.querySelector(".or-logo"); if (!logo) return;
    const T = themeOf(title), src = logo.getAttribute("src");
    media.style.setProperty("--lx-logo", `url("${new URL(src, document.baseURI).href}")`); media.style.setProperty("--lx-d", `${idx * .9}s`);
    const mk = (tag, cls, attrs = {}) => { const e = document.createElement(tag); e.className = cls; Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
    const rays = mk("div", "lx-rays", { "aria-hidden": "true" });
    const bloom = mk("img", "lx-bloom", { src, alt: "", "aria-hidden": "true", loading: "lazy", decoding: "async" });
    const sweep = mk("div", "lx-sweep", { "aria-hidden": "true" });
    media.insertBefore(rays, logo); media.insertBefore(bloom, logo); media.appendChild(sweep);
    if (reduce) return;
    const cv = mk("canvas", "lx-fx", { "aria-hidden": "true" }); media.appendChild(cv);
    const c = cv.getContext("2d"), dpr = Math.min(1.5, devicePixelRatio || 1);
    const o = { c, cv, T, dpr, ps: [] };
    const size = () => { const r = media.getBoundingClientRect(); cv.width = Math.max(2, r.width * dpr); cv.height = Math.max(2, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); o.ps = Array.from({ length: T.n }, () => spawn(T, r.width, r.height, true)); };
    size(); new ResizeObserver(size).observe(media);
    new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { live.add(o); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } } else live.delete(o);
    }), { threshold: .05 }).observe(media);
  }

  function init() {
    const medias = document.querySelectorAll(".or-media"); if (!medias.length) return false;
    medias.forEach(mount);
    // ambient light follows the game that is on screen
    const amb = document.createElement("div"); amb.className = "lx-ambient"; amb.setAttribute("aria-hidden", "true"); document.body.appendChild(amb);
    const io = new IntersectionObserver(es => {
      const e = es.filter(x => x.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (e) { amb.style.setProperty("--lx-amb", getComputedStyle(e.target).getPropertyValue("--ac").trim() || "#e52d36"); amb.classList.add("on"); }
      else if (!document.querySelector(".or-spread:not(.hidden) .or-media:hover")) amb.classList.remove("on");
    }, { threshold: [.25, .5, .75] });
    document.querySelectorAll(".or-spread").forEach(s => io.observe(s));
    return true;
  }
  const boot = () => { if (!init()) setTimeout(boot, 250); };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
