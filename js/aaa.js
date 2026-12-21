/* =====================================================================
   AAA LAYER
   1. WebGL hero: shader transitions between games (liquid displacement,
      RGB split, mouse ripples, slow camera push)
   2. Inertial smooth scrolling (Lenis) + hero depth on scroll
   3. Title scramble on every game change
   4. Cinematic image reveals + scroll parallax in the game list
   Everything degrades: no WebGL / touch / reduced motion = v2 site as before.
   ===================================================================== */
(() => {
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const REDUCE = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const LITE = root.classList.contains("lite");
  if (REDUCE) return;

  /* ---------- 2. Smooth scroll ---------- */
  let lenis = null;
  if (!LITE && window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothTouch: false });
    window.__lenis = lenis;
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    $$("dialog").forEach(d => {
      d.setAttribute("data-lenis-prevent", "");
      new MutationObserver(() => d.open ? lenis.stop() : lenis.start()).observe(d, { attributes: true, attributeFilter: ["open"] });
    });
    const mn = $("#mnav");
    if (mn) { mn.setAttribute("data-lenis-prevent", ""); }
  }

  /* hero depth: the picture sinks slower than the page */
  const heroEl = $(".hero-cine"), media = $("#hcMedia");
  if (heroEl && media && !LITE) {
    addEventListener("scroll", () => {
      const y = scrollY, h = heroEl.offsetHeight;
      if (y > h * 1.2) return;
      media.style.transform = `translate3d(0,${(y * 0.28).toFixed(1)}px,0) scale(${(1 + Math.min(y / h, 1) * 0.08).toFixed(4)})`;
    }, { passive: true });
  }

  /* ---------- 3. Scramble ---------- */
  const GL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/<>";
  const scramble = (el, to, dur = 650) => {
    if (!el) return;
    const t0 = performance.now(), n = to.length;
    cancelAnimationFrame(el.__sc);
    const step = now => {
      const k = Math.min(1, (now - t0) / dur);
      let out = "";
      for (let i = 0; i < n; i++) {
        const c = to[i];
        out += (c === " " || c === ":" || i < k * n * 1.15 - 2) ? c : GL[(Math.random() * GL.length) | 0];
      }
      el.textContent = out;
      if (k < 1) el.__sc = requestAnimationFrame(step); else el.textContent = to;
    };
    el.__sc = requestAnimationFrame(step);
  };

  /* ---------- 1. WebGL hero ---------- */
  const tabs = $("#hcTabs");
  const slides = $$(".hc-slide", media || document);
  const FINE = matchMedia("(pointer:fine) and (hover:hover)").matches;
  const heroGL = () => {
    if (LITE || !media || !slides.length) return;
    const cv = document.createElement("canvas");
    cv.id = "hx"; cv.setAttribute("aria-hidden", "true");
    const gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) return;

    const vs = "attribute vec2 a;varying vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}";
    const fs = `precision highp float;varying vec2 u;
uniform sampler2D t0,t1;uniform float p,T,z,U;uniform vec2 R,M,V,s0,s1;uniform vec3 a0,a1;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 q){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(q);q=q*2.03+3.1;a*=.5;}return s;}
vec2 cover(vec2 c,vec2 im){float ra=R.x/R.y,ri=im.x/im.y;vec2 s=ra>ri?vec2(1.,ri/ra):vec2(ra/ri,1.);return (c-.5)*s+.5;}
vec3 S(sampler2D t,vec2 c,vec2 im,float k,vec2 dir){
  vec2 q=cover(c,im);
  return vec3(texture2D(t,q+dir*k).r,texture2D(t,q).g,texture2D(t,q-dir*k).b);
}
void main(){
  vec2 c=u;
  vec2 d=c-M;float dl=length(d*vec2(R.x/R.y,1.));
  float vel=length(V);
  c+=normalize(d+1e-4)*sin(dl*38.-T*3.)*exp(-dl*5.)*.006*(.25+vel*14.);
  c=(c-.5)/z+.5;
  c+=(M-.5)*-.018;
  float nn=fbm(c*3.+T*.05);
  float edge=c.x*.55+nn*.45;
  float m=smoothstep(edge-.16,edge+.16,p*1.32-.16);
  vec2 w=vec2(nn-.5,fbm(c*3.+9.)-.5);
  vec2 u0=c+w*.22*p, u1=c-w*.22*(1.-p);
  float k=p*(1.-p)*.05+vel*.012+U*.0035;
  vec2 dir=normalize(vec2(1.,.35));
  vec3 A=S(t0,u0,s0,k,dir),B=S(t1,u1,s1,k,dir);
  vec3 col=mix(A,B,m);
  col*=1.12;
  col=pow(col,vec3(.96));
  vec2 q=u-.5;col*=1.-.35*dot(q,q)*1.6;
  vec3 ac=mix(a0,a1,m);
  col=mix(col,col*(.7+ac*1.1),.4);
  float fy=abs(u.y-M.y),fx=abs(u.x-M.x);
  col+=ac*exp(-fy*60.)*exp(-fx*2.4)*.10+vec3(.85,.92,1.)*exp(-fy*240.)*exp(-fx*3.2)*.07;
  col+=ac*exp(-length(vec2(fx*R.x/R.y,fy))*6.)*.05;
  if(U>.001){
    vec2 qa=cover(u0,s0),qb=cover(u1,s1),ox=vec2(R.y/R.x,1.);
    vec3 bl=vec3(0.);
    for(int i=0;i<8;i++){float an=float(i)*.785398;vec2 o=vec2(cos(an),sin(an))*.016*ox;bl+=mix(texture2D(t0,qa+o).rgb,texture2D(t1,qb+o).rgb,m);}
    bl/=8.;
    col+=max(bl-.5,0.)*1.6*U;
    float fg=fbm(c*2.2+vec2(T*.02,-T*.015));
    col+=ac*fg*fg*.38*U*(1.-u.y*.55);
    col+=vec3(.55,.8,1.)*exp(-fy*420.)*exp(-fx*1.3)*.10*U;
    col=mix(col,col*col*(3.-2.*col),.35*U);
    col*=mix(vec3(1.),vec3(.93,1.,1.09),U*(1.-dot(col,vec3(.333))));
    col*=1.-.3*U*dot(q,q)*2.;
  }
  col+=(h(u*R+fract(T)*91.)-.5)*(.05+.03*U);
  gl_FragColor=vec4(col,1.);
}`;
    const sh = (t, c) => { const o = gl.createShader(t); gl.shaderSource(o, c); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const al = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    const U = k => gl.getUniformLocation(pr, k);
    const uU = U("U"), uR = U("R"), uM = U("M"), uV = U("V"), uT = U("T"), uP = U("p"), uZ = U("z"), uS0 = U("s0"), uS1 = U("s1"), uA0 = U("a0"), uA1 = U("a1");
    gl.uniform1i(U("t0"), 0); gl.uniform1i(U("t1"), 1);

    /* build one texture per slide (logo slides are composed on a canvas, same look as the CSS version) */
    const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    const build = async sl => {
      const ac = (sl.style.getPropertyValue("--ac") || "#e52d36").trim();
      const ph = $(".hc-photo", sl), lg = $(".hc-logo", sl);
      if (ph) return { src: await load(ph.getAttribute("src")), w: 0 };
      const W = 1920, H = 1080, c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d"); x.fillStyle = "#050506"; x.fillRect(0, 0, W, H);
      const g = x.createRadialGradient(W * .72, H * .38, 0, W * .72, H * .38, W * .5);
      g.addColorStop(0, ac + "6b"); g.addColorStop(1, "transparent"); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const im = await load(lg.getAttribute("src"));
      const lw = W * .5, lh = lw * im.naturalHeight / im.naturalWidth;
      x.globalCompositeOperation = "screen"; 
      x.drawImage(im, W * .93 - lw, (H - lh) / 2 - H * .04, lw, lh);
      return { src: c };
    };
    const hex = h => { h = (h || "#e52d36").trim().replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); const n = parseInt(h, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    const acs = slides.map(sl => hex(sl.style.getPropertyValue("--ac")));
    const mk = src => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      const pot = (src.width & (src.width - 1)) === 0 && (src.height & (src.height - 1)) === 0;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return { t, w: src.width || src.naturalWidth, h: src.height || src.naturalHeight };
    };

    Promise.all(slides.map(build)).then(list => {
      let texs;
      try { texs = list.map(o => mk(o.src)); } catch (e) { return; }
      /* tainted canvas (opened as file://) throws on upload: bail out cleanly */
      if (gl.getError() !== gl.NO_ERROR) return;
      media.appendChild(cv); media.classList.add("gl");

      let ulOn = false; try { ulOn = localStorage.getItem("vxultra") === "1"; } catch (e) {}
      let ulT = ulOn ? 1 : 0, ul = ulT;
      let dpr = Math.min(devicePixelRatio || 1, ulOn ? 2 : 1.5);
      let qs = 1, acc = 0, fr = 0, warm = 0;
      const rs = () => { cv.width = Math.round(cv.clientWidth * dpr * qs); cv.height = Math.round(cv.clientHeight * dpr * qs); gl.viewport(0, 0, cv.width, cv.height); };
      rs(); addEventListener("resize", rs, { passive: true });

      let cur = Math.max(0, $$(".hc-tab", tabs).findIndex(t => t.classList.contains("on")));
      let from = cur, to = cur, prog = 1, tStart = 0, pt = performance.now(), zoomT0 = performance.now();
      let mx = .5, my = .5, tmx = .5, tmy = .5, vx = 0, vy = 0, vis = true;
      if (FINE) addEventListener("pointermove", e => {
        const r = cv.getBoundingClientRect();
        tmx = (e.clientX - r.left) / r.width; tmy = 1 - (e.clientY - r.top) / r.height;
      }, { passive: true });

      const go = i => {
        if (i === to) return;
        from = (prog >= 1) ? to : (prog > .5 ? to : from); to = i; prog = 0; tStart = performance.now(); zoomT0 = tStart;
      };
      /* follow the slide changes made by replace.js */
      new MutationObserver(() => {
        const i = $$(".hc-tab", tabs).findIndex(t => t.classList.contains("on"));
        if (i < 0 || i === to) return;
        go(i);
        window.dispatchEvent(new CustomEvent("vx:slide", { detail: { i } }));
        const g = ["01", "02"]; /* keep linter quiet */
        scramble($("#hcTitle"), $("#hcTitle").textContent, 700);
        scramble($("#hcKickerText"), $("#hcKickerText").textContent, 500);
      }).observe(tabs, { subtree: true, attributes: true, attributeFilter: ["class"] });

      const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const draw = now => {
        requestAnimationFrame(draw);
        if (!vis || document.hidden) return;
        const dt = Math.min(.25, (now - pt) / 1000); pt = now;
        if (++warm > 90) { acc += dt; if (++fr === 40) { if (acc / fr > .028 && qs > (ulT ? .75 : .5)) { qs -= .15; rs(); } acc = fr = 0; } }
        if (prog < 1) prog = Math.min(1, (now - tStart) / 1500);
        const px = mx, py = my;
        mx += (tmx - mx) * .08; my += (tmy - my) * .08;
        vx += ((mx - px) * 60 - vx) * .2; vy += ((my - py) * 60 - vy) * .2;
        ul += (ulT - ul) * Math.min(1, dt * 2.6); gl.uniform1f(uU, ul);
        const A = texs[from], B = texs[to], z = 1.02 + Math.min((now - zoomT0) / 9000, 1) * .05;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t);
        gl.uniform2f(uR, cv.width, cv.height); gl.uniform2f(uM, mx, my); gl.uniform2f(uV, vx, vy);
        gl.uniform1f(uT, now / 1000); gl.uniform1f(uP, ease(prog)); gl.uniform1f(uZ, z);
        gl.uniform3fv(uA0, acs[from]); gl.uniform3fv(uA1, acs[to]); gl.uniform2f(uS0, A.w, A.h); gl.uniform2f(uS1, B.w, B.h);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      new IntersectionObserver(e => { vis = e[0].isIntersecting; }).observe(heroEl);
      requestAnimationFrame(draw);

      /* ---------- ULTRA: flagship visuals (header button) ---------- */
      const na = $(".nav-actions");
      if (na && FINE) {
        const lite = document.createElement("div"); lite.id = "ulight"; lite.setAttribute("aria-hidden", "true"); document.body.appendChild(lite);
        let lx = innerWidth / 2, ly = innerHeight / 2, tx = lx, ty = ly;
        addEventListener("pointermove", e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
        const follow = () => { lx += (tx - lx) * .12; ly += (ty - ly) * .12; lite.style.transform = `translate3d(${lx.toFixed(1)}px,${ly.toFixed(1)}px,0)`; requestAnimationFrame(follow); };
        requestAnimationFrame(follow);

        const btn = document.createElement("button");
        btn.type = "button"; btn.className = "ultra-btn"; btn.dataset.cursor = "Ultra";
        btn.setAttribute("aria-label", "Ultra graphics mode");
        btn.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0l1.4 4.6L12 6 7.4 7.4 6 12 4.6 7.4 0 6l4.6-1.4z"/></svg><span>Ultra</span>';
        na.insertBefore(btn, na.firstChild);
        const apply = (on, save) => {
          ulT = on ? 1 : 0; ulOn = on;
          root.classList.toggle("ultra", on);
          btn.setAttribute("aria-pressed", String(on));
          dpr = Math.min(devicePixelRatio || 1, on ? 2 : 1.5); qs = 1; acc = fr = 0; warm = 0; rs();
          if (save) { try { localStorage.setItem("vxultra", on ? "1" : "0"); } catch (e) {} }
          window.dispatchEvent(new CustomEvent("vx:ultra", { detail: { on } }));
        };
        btn.addEventListener("click", () => apply(!ulOn, true));
        apply(ulOn, false);
      }
    }).catch(() => {});
  };
  heroGL();

  /* ---------- 4. Reveals + parallax in the list ---------- */
  const spreads = $$(".or-spread");
  if (spreads.length && "IntersectionObserver" in window) {
    root.classList.add("aaa");
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .18 });
    spreads.forEach(s => io.observe(s));
    if (!LITE) {
      const items = spreads.map(s => ({ m: $(".or-media", s) }));
      const upd = () => {
        const vh = innerHeight;
        for (const it of items) {
          const r = it.m.getBoundingClientRect();
          if (r.bottom < -50 || r.top > vh + 50) continue;
          const k = (r.top + r.height / 2 - vh / 2) / vh;
          it.m.style.setProperty("--sy", (k * -34).toFixed(1) + "px");
        }
      };
      addEventListener("scroll", upd, { passive: true }); upd();
    }
  }
})();
