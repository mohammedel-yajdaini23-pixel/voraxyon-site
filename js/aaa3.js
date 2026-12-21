/* =====================================================================
   PHONE LAYER: swipe the hero between games, finger/tilt parallax,
   tap ripples, haptic ticks, active tab scrolls into view.
   ===================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Lite/phone hero: compose logo slides (logo + game glow) onto a canvas.
     This avoids the black box that CSS blend modes leave around the logo images. */
  if (document.documentElement.classList.contains("lite")) {
    const hero0 = $(".hero-cine"), media = $("#hcMedia");
    if (hero0 && media) $$(".hc-slide", media).forEach(sl => {
      const lg = $(".hc-logo", sl); if (!lg) return;
      const ac = (sl.style.getPropertyValue("--ac") || "#e52d36").trim();
      const im = new Image();
      im.onload = () => {
        const k = Math.min(devicePixelRatio || 1, 2), W = Math.round(hero0.clientWidth * k), H = Math.round(hero0.clientHeight * k);
        const c = document.createElement("canvas"); c.width = W; c.height = H; c.className = "hc-logo-canvas";
        const x = c.getContext("2d"); x.fillStyle = "#050506"; x.fillRect(0, 0, W, H);
        const g = x.createRadialGradient(W * .5, H * .3, 0, W * .5, H * .3, W * .8);
        g.addColorStop(0, ac.length === 7 ? ac + "7a" : ac); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
        const lw = W * .86, lh = lw * im.naturalHeight / im.naturalWidth;
        x.globalCompositeOperation = "screen"; x.drawImage(im, (W - lw) / 2, H * .3 - lh / 2, lw, lh);
        const w = $(".hc-logo-wrap", sl); if (w) w.replaceWith(c);
      };
      im.src = lg.getAttribute("src");
    });
  }

  if (!matchMedia("(pointer:coarse)").matches) return;
  const hero = $(".hero-cine"), tabs = $("#hcTabs");
  if (!hero || !tabs) return;
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const list = () => $$(".hc-tab", tabs);
  const idx = () => list().findIndex(t => t.classList.contains("on"));
  const go = d => { const l = list(), i = (idx() + d + l.length) % l.length; l[i].click(); };

  /* swipe */
  let sx = 0, sy = 0, st = 0, lock = false;
  hero.addEventListener("touchstart", e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); lock = false; }, { passive: true });
  hero.addEventListener("touchmove", e => {
    const t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (!lock && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) lock = true;
    const r = hero.getBoundingClientRect();
    hero.style.setProperty("--px", ((t.clientX - r.left) / r.width - .5).toFixed(3));
    hero.style.setProperty("--py", ((t.clientY - r.top) / r.height - .5).toFixed(3));
  }, { passive: true });
  hero.addEventListener("touchend", e => {
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4 && Date.now() - st < 700) { go(dx < 0 ? 1 : -1); buzz(10); }
    else if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && !e.target.closest("a,button")) {
      const r = hero.getBoundingClientRect(), d = document.createElement("i");
      d.className = "hc-ripple"; d.style.left = (t.clientX - r.left) + "px"; d.style.top = (t.clientY - r.top) + "px";
      hero.appendChild(d); setTimeout(() => d.remove(), 900);
    }
  }, { passive: true });

  /* swipe hint (once) */
  try { if (!sessionStorage.getItem("vxhint")) { const h = document.createElement("div"); h.className = "hc-hint"; h.textContent = "Swipe ↔"; hero.appendChild(h); sessionStorage.setItem("vxhint", "1"); setTimeout(() => h.remove(), 7000); } } catch (e) {}

  /* keep the active tab visible + haptic tick */
  new MutationObserver(() => {
    const a = list()[idx()]; if (!a) return;
    tabs.scrollTo({ left: a.offsetLeft - 8, behavior: "smooth" }); buzz(6);
  }).observe(tabs, { subtree: true, attributes: true, attributeFilter: ["class"] });

  /* tilt parallax where the browser allows it without a prompt (Android) */
  if ("DeviceOrientationEvent" in window && typeof DeviceOrientationEvent.requestPermission !== "function") {
    let busy = false;
    addEventListener("deviceorientation", e => {
      if (busy || e.gamma == null) return; busy = true;
      requestAnimationFrame(() => {
        busy = false;
        hero.style.setProperty("--px", Math.max(-.5, Math.min(.5, e.gamma / 60)).toFixed(3));
        hero.style.setProperty("--py", Math.max(-.5, Math.min(.5, (e.beta - 50) / 80)).toFixed(3));
      });
    }, { passive: true });
  }

  /* haptic on game cards / buttons */
  document.addEventListener("click", e => { if (e.target.closest(".or-media,.hc-btn,.or-pill")) buzz(8); }, { passive: true });
})();
