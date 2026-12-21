/* Mouse effects for the v2 hero + game list (tilt, spotlight, magnetic, parallax, cursor labels).
   The blade trail, fog and cursor label themselves live in main.js. */
(() => {
  const root = document.documentElement;
  if (root.classList.contains("lite")) return;
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  if (!matchMedia("(pointer:fine) and (hover:hover)").matches) return;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // cursor hover labels
  $$(".or-media").forEach(e => e.dataset.cursor = "Dossier");
  $$(".hc-tab").forEach(e => e.dataset.cursor = "Open");
  const pl = document.getElementById("hcPlay"); if (pl) pl.dataset.cursor = "Play";

  // 3D tilt + spotlight on each game image
  $$(".or-media").forEach(c => {
    c.addEventListener("pointermove", e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      c.style.setProperty("--ry", ((x - .5) * 7).toFixed(2) + "deg"); c.style.setProperty("--rx", ((.5 - y) * 6).toFixed(2) + "deg");
    });
    c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
  });

  // magnetic buttons
  $$(".hc-btn, .or-pill").forEach(b => {
    b.addEventListener("pointermove", e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * .18).toFixed(1)}px,${((e.clientY - r.top - r.height / 2) * .28).toFixed(1)}px)`;
    });
    b.addEventListener("pointerleave", () => { b.style.transform = ""; });
  });

  // hero parallax: image and logo drift with the mouse
  const hero = document.querySelector(".hero-cine");
  if (hero) {
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const tick = () => {
      x += (tx - x) * .08; y += (ty - y) * .08;
      hero.style.setProperty("--px", x.toFixed(3)); hero.style.setProperty("--py", y.toFixed(3));
      raf = (Math.abs(tx - x) > .002 || Math.abs(ty - y) > .002) ? requestAnimationFrame(tick) : 0;
    };
    hero.addEventListener("pointermove", e => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5;
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(tick); });
  }
})();
