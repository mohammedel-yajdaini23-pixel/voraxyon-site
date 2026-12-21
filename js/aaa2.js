/* =====================================================================
   AAA LAYER 2: ember particles that react to the mouse.
   ULTRA mode (header button, see aaa.js) nearly triples the embers and makes them brighter.
   ===================================================================== */
(() => {
  const root = document.documentElement;
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const LITE = root.classList.contains("lite");
  const $ = (s, r = document) => r.querySelector(s);
  const hero = $(".hero-cine");

  /* ---------- Embers ---------- */
  if (hero) {
    const cv = document.createElement("canvas"); cv.id = "embers"; cv.setAttribute("aria-hidden", "true");
    hero.insertBefore(cv, $(".hc-scrim"));
    const g = cv.getContext("2d");
    let W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, LITE ? 1 : 1.5);
    const rs = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    rs(); addEventListener("resize", rs, { passive: true });
    let col = "255,70,60";
    const setCol = () => {
      const a = (getComputedStyle($("#hcKicker")).getPropertyValue("--ac") || "#e52d36").trim().replace("#", "");
      const n = parseInt(a.length === 3 ? a.replace(/./g, "$&$&") : a, 16);
      col = [(n >> 16 & 255), (n >> 8 & 255), (n & 255)].map(v => Math.min(255, v + 40)).join(",");
    };
    setCol(); addEventListener("vx:slide", () => setTimeout(setCol, 30));
    const N0 = LITE ? 26 : 90, NMAX = LITE ? 26 : 260, P = [];
    const mk = (init) => ({ x: Math.random() * W, y: init ? Math.random() * H : H + 10, z: Math.random(), vx: 0, vy: 0, ph: Math.random() * 6.28 });
    for (let i = 0; i < NMAX; i++) P.push(mk(true));
    let mx = -999, my = -999, pmx = 0, pmy = 0, wx = 0, wy = 0, vis = true;
    addEventListener("pointermove", e => {
      const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
    }, { passive: true });
    new IntersectionObserver(e => { vis = e[0].isIntersecting; }).observe(hero);
    let t = 0;
    const draw = () => {
      requestAnimationFrame(draw);
      if (!vis || document.hidden) return;
      t += .016;
      wx = (mx - pmx) * .5; wy = (my - pmy) * .5; pmx = mx; pmy = my;
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      const up = root.classList.contains("ultra"), cnt = up ? NMAX : N0, ub = up ? 1.45 : 1, ur = up ? 1.25 : 1;
      for (let pi = 0; pi < cnt; pi++) {
        const p = P[pi];
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if (d2 < 16000) { const f = (1 - d2 / 16000) * .5; p.vx += dx * f * .02 + wx * .03 * f; p.vy += dy * f * .02 + wy * .03 * f; }
        p.vx += Math.sin(t * .8 + p.ph) * .012; p.vy += -.012 * (.4 + p.z);
        p.vx *= .97; p.vy *= .97;
        p.x += p.vx * (.5 + p.z); p.y += p.vy * (.5 + p.z);
        if (p.y < -12 || p.x < -20 || p.x > W + 20) Object.assign(p, mk(false));
        const tw = .55 + .45 * Math.sin(t * 3 + p.ph), r = (.6 + p.z * 1.9) * ur;
        const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 5);
        gr.addColorStop(0, `rgba(${col},${Math.min(1, .55 * ub * tw * (.4 + p.z * .6)).toFixed(3)})`); gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r * 5, 0, 6.283); g.fill();
      }
    };
    requestAnimationFrame(draw);
  }
})();
