/* =====================================================================
   FLAGSHIP PANEL: Kandisha / Murim Login with a blade-cut transition.
   A slash draws across the stage, the current scene is cut in two along it
   and the halves fall away to reveal the other game. Auto-plays (8s) while
   visible, pauses on hover/focus, supports tabs, arrow keys and swipe.
   ===================================================================== */
(() => {
  const stage = document.getElementById("flStage");
  if (!stage) return;
  const slides = [...stage.querySelectorAll(".fl-slide")];
  const tabs = [...stage.querySelectorAll(".fl-tab")];
  const line = stage.querySelector(".fl-slash line");
  const flash = stage.querySelector(".fl-flash");
  const REDUCE = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const FINE = matchMedia("(pointer:fine) and (hover:hover)").matches;
  let cur = 0, busy = false, seen = false;

  const mark = to => {
    slides.forEach((s, i) => { s.setAttribute("aria-hidden", String(i !== to)); });
    tabs.forEach((t, i) => {
      t.classList.toggle("on", i === to);
      t.setAttribute("aria-selected", String(i === to));
      t.tabIndex = i === to ? 0 : -1;
      /* restart the progress bar */
      const u = t.querySelector("u"); if (u) { const n = u.cloneNode(true); u.replaceWith(n); }
    });
  };

  const go = to => {
    to = (to + slides.length) % slides.length;
    if (busy || to === cur) return;
    const from = slides[cur], next = slides[to];
    if (REDUCE) {
      from.classList.remove("on"); next.classList.add("on"); cur = to; mark(to); return;
    }
    busy = true;
    const r = stage.getBoundingClientRect(), W = r.width, H = r.height;
    /* the blade alternates direction on each cut */
    const [y1, y2] = to === 1 ? [64, 26] : [30, 68];
    line.setAttribute("y1", y1); line.setAttribute("y2", y2);
    const dx = W, dy = (y2 - y1) / 100 * H, len = Math.hypot(dx, dy);
    const nx = dy / len, ny = -dx / len;        /* unit normal pointing to the upper half */
    const D = Math.min(H * .26, 260);

    stage.classList.add("hold"); stage.classList.remove("play");
    /* 1. the slash */
    line.style.opacity = 1;
    line.parentNode.animate([{ clipPath: "inset(-50% 100% -50% 0)" }, { clipPath: "inset(-50% -6% -50% -6%)" }], { duration: 170, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" });
    setTimeout(() => {
      /* 2. cut: two copies of the old scene fall away, new scene is already underneath */
      const mkHalf = clip => {
        const c = from.cloneNode(true);
        c.removeAttribute("id"); c.querySelectorAll("[id]").forEach(e => e.removeAttribute("id"));
        c.setAttribute("aria-hidden", "true"); c.inert = true;
        c.classList.add("fl-half", "on"); c.style.clipPath = clip;
        c.querySelectorAll(".fl-img").forEach(i => { i.style.animation = "none"; });
        stage.insertBefore(c, line.parentNode); return c;
      };
      const A = mkHalf(`polygon(0 0,100% 0,100% ${y2}%,0 ${y1}%)`);
      const B = mkHalf(`polygon(0 ${y1}%,100% ${y2}%,100% 100%,0 100%)`);
      from.classList.remove("on"); from.classList.remove("enter");
      next.classList.add("on", "enter");
      mark(to); cur = to;
      stage.classList.remove("shake"); void stage.offsetWidth; stage.classList.add("shake");
      flash.animate([{ opacity: .5 }, { opacity: 0 }], { duration: 300, easing: "ease-out" });
      line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, delay: 60, easing: "ease-out", fill: "forwards" }).finished.then(() => { line.style.opacity = 0; line.parentNode.getAnimations().forEach(a => a.cancel()); line.getAnimations().forEach(a => a.cancel()); }).catch(() => {});
      const T = 950, ease = "cubic-bezier(.7,0,.16,1)";
      const aA = A.animate([
        { transform: "translate3d(0,0,0) rotate(0deg)", opacity: 1 },
        { transform: `translate3d(${nx * D}px,${ny * D}px,0) rotate(${-1.4}deg)`, opacity: 0 }
      ], { duration: T, easing: ease, fill: "forwards" });
      const aB = B.animate([
        { transform: "translate3d(0,0,0) rotate(0deg)", opacity: 1 },
        { transform: `translate3d(${-nx * D}px,${-ny * D}px,0) rotate(${1.4}deg)`, opacity: 0 }
      ], { duration: T, easing: ease, fill: "forwards" });
      let done = false;
      const finish = () => {
        if (done) return; done = true;
        aA.cancel(); aB.cancel(); A.remove(); B.remove(); busy = false;
        stage.classList.remove("hold", "shake"); sync();
      };
      Promise.all([aA.finished, aB.finished]).then(finish, finish);
      setTimeout(finish, T + 500);   /* safety net if frames are throttled */
    }, 150);
  };

  /* auto-advance: the active tab's progress bar finishing = next title */
  stage.addEventListener("animationend", e => { if (e.animationName === "flProg" && !REDUCE) go(cur + 1); });

  let vis = false, hov = false, foc = false;
  function sync() {
    if (busy) return;
    stage.classList.toggle("play", vis && !REDUCE);
    stage.classList.toggle("hold", hov || foc);
    stage.classList.toggle("nofill", REDUCE);
  }
  new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && !seen) { seen = true; slides[1].querySelector("img").loading = "eager"; } sync(); }, { threshold: .45 }).observe(stage);
  stage.addEventListener("pointerenter", () => { hov = true; sync(); });
  stage.addEventListener("pointerleave", () => { hov = false; sync(); });
  stage.addEventListener("focusin", () => { foc = true; sync(); });
  stage.addEventListener("focusout", () => { foc = false; sync(); });
  document.addEventListener("visibilitychange", () => { vis = vis && !document.hidden; sync(); });

  tabs.forEach((t, i) => {
    t.addEventListener("click", () => go(i));
    t.addEventListener("keydown", e => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault(); const to = (cur + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length; go(to); tabs[to].focus();
      }
    });
  });

  /* swipe */
  let sx = 0, sy = 0, sid = null;
  stage.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" || e.target.closest("a,button")) return; sx = e.clientX; sy = e.clientY; sid = e.pointerId; });
  stage.addEventListener("pointerup", e => {
    if (e.pointerId !== sid) return; sid = null;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(cur + (dx < 0 ? 1 : -1));
  });

  /* mouse parallax (stronger in Ultra via --pm) */
  if (FINE && !REDUCE) {
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const loop = () => {
      x += (tx - x) * .07; y += (ty - y) * .07;
      stage.style.setProperty("--px", x.toFixed(3)); stage.style.setProperty("--py", y.toFixed(3));
      raf = (Math.abs(tx - x) > .002 || Math.abs(ty - y) > .002) ? requestAnimationFrame(loop) : 0;
    };
    stage.addEventListener("pointermove", e => {
      const r = stage.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * 2; ty = ((e.clientY - r.top) / r.height - .5) * 2;
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    stage.addEventListener("pointerleave", () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(loop); });
  }

  mark(0); sync();
})();
