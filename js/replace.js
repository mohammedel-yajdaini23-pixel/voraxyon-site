/* =====================================================================
   POWERS:
   1. Full-Bleed Cinema Hero + Bottom 01–06 Horizontal Tab Bar
   2. "SIX ORIGINALS" Alternating Widescreen Spreads + Filter Pills
   3. Clean Dossier & Teaser triggers wired into original modals
   ===================================================================== */
(() => {
  const GAMES = [
    {
      cat: "horror",
      title: "KANDISHA: PART I",
      tag: "Flagship · Solo Horror",
      genre: "Psychological Horror",
      players: "Solo",
      pitch: "A quiet riad after midnight. Every lantern draws attention, every silence hides something watching.",
      desc: "Inspired by North African folklore, Kandisha: Part I traps you inside an atmospheric labyrinth of carved corridors, echoing courtyards, and relentless dread.",
      logo: "img/game-1.jpg",
      photo: "img/key-art.jpg",
      ac: "#e52d36",
      flagship: true,
      status: "Coming Soon"
    },
    {
      cat: "multi",
      title: "PROPTOUR",
      tag: "Multiplayer · Party",
      genre: "Party Hide & Seek",
      players: "Up to 12",
      pitch: "Blend into the room, outsmart the hunters, and turn everyday objects into pure comedy.",
      desc: "Up to 12 players collide in fast, unpredictable rounds packed with clever disguises, last-second escapes, and chaotic laughs with friends.",
      logo: "img/game-2.jpg",
      ac: "#f5b727",
      status: "Coming Soon"
    },
    {
      cat: "multi",
      title: "I HATE MOSQUITO",
      tag: "Multiplayer · Chaos",
      genre: "Arcade Party",
      players: "Up to 10",
      pitch: "One relentless buzz. Ten panicked friends. Survive the night before patience runs out.",
      desc: "Fast, absurd multiplayer mayhem built for unforgettable game nights. Dodge, swat, bait your friends, and embrace the chaos.",
      logo: "img/game-3.jpg",
      ac: "#3cd070",
      status: "Coming Soon"
    },
    {
      cat: "multi",
      title: "CLASSROOM",
      tag: "Multiplayer · Comedy",
      genre: "Social Chaos",
      players: "Up to 8",
      pitch: "Mischief, timing, and terrible ideas across a schoolroom built to spiral out of control.",
      desc: "A wildly replayable multiplayer sandbox for up to 8 players. Pull off stunts, frame your classmates, and try not to get caught.",
      logo: "img/game-4.jpg",
      ac: "#6b9be0",
      status: "Coming Soon"
    },
    {
      cat: "story",
      title: "THE LAST CRUMB",
      tag: "Story Co-op · 2 Players",
      genre: "Comedic Adventure",
      players: "2 Players",
      pitch: "Two partners. One absurd journey. Every solution depends on trust, timing, and bad luck.",
      desc: "A heartfelt, comedic two-player adventure built from the ground up for shared play, clever puzzles, and ridiculous detours.",
      logo: "img/game-6.jpg",
      ac: "#e8b47d",
      status: "Coming Soon"
    },
    {
      cat: "flagship",
      title: "MURIM LOGIN",
      tag: "Flagship · Solo Story",
      genre: "Action Narrative",
      players: "Solo",
      pitch: "An unrivaled Heavenly Demon awakened inside an unforgiving world—power trapped behind iron walls.",
      desc: "Our most ambitious long-term story production, blending stark rain-soaked atmosphere, sharp combat fantasy, and a gripping solo ascent.",
      logo: "img/game-8.jpg",
      photo: "img/murim-art.jpg",
      ac: "#e52d36",
      flagship: true,
      status: "Coming Soon"
    }
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- Build Full-Bleed Cinema Hero ---- */
  const hcMedia = $("#hcMedia"), hcTabs = $("#hcTabs");
  if (hcMedia && hcTabs) {
    hcMedia.innerHTML = GAMES.map((g, i) => `
      <div class="hc-slide ${i === 0 ? "on" : ""}" style="--ac:${g.ac}">
        ${g.photo ? `<img class="hc-photo" src="${g.photo}" alt="" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : ""}
        ${!g.photo ? `<div class="hc-logo-wrap"><img class="hc-logo" src="${g.logo}" alt="" loading="lazy" decoding="async"></div>` : ""}
      </div>`).join("");

    hcTabs.innerHTML = GAMES.map((g, i) => `
      <button type="button" class="hc-tab ${i === 0 ? "on" : ""}" role="tab" aria-selected="${i === 0}" data-h="${i}" style="--ac:${g.ac}">
        <small>0${i + 1}</small><b>${g.title}</b>
      </button>`).join("");

    let cur = 0, timer;
    const slides = $$(".hc-slide", hcMedia), tabs = $$(".hc-tab", hcTabs);
    const show = i => {
      cur = (i + GAMES.length) % GAMES.length;
      const g = GAMES[cur];
      slides.forEach((s, idx) => s.classList.toggle("on", idx === cur));
      tabs.forEach((t, idx) => { t.classList.toggle("on", idx === cur); t.setAttribute("aria-selected", String(idx === cur)); });
      $("#hcKicker").style.setProperty("--ac", g.ac);
      $("#hcKickerText").textContent = g.tag + (g.status ? " · " + g.status : "");
      $("#hcTitle").textContent = g.title;
      $("#hcSub").textContent = g.pitch;
    };
    const auto = () => {
      clearInterval(timer);
      if (!matchMedia("(prefers-reduced-motion:reduce)").matches) {
        timer = setInterval(() => show(cur + 1), 6500);
      }
    };
    hcTabs.addEventListener("click", e => {
      const b = e.target.closest("[data-h]");
      if (b) { show(+b.dataset.h); auto(); }
    });
    const exp = $("#hcExplore");
    if (exp) exp.addEventListener("click", () => openDossier(cur));
    const play = $("#hcPlay");
    if (play) play.addEventListener("click", () => {
      const tb = $("#trailerBtn");
      if (tb) tb.click();
      else {
        const tdlg = $("#tdlg"), tbox = $("#tbox");
        if (tdlg && tbox) {
          tbox.innerHTML = '<video poster="media/poster.jpg" controls autoplay playsinline><source src="media/trailer.mp4" type="video/mp4"><source src="media/trailer.webm" type="video/webm"></video>';
          tdlg.showModal();
        }
      }
    });
    auto();
  }

  /* ---- Build "SIX ORIGINALS" Alternating Spreads ---- */
  const host = $("#orSpreads");
  if (host) {
    host.innerHTML = GAMES.map((g, i) => `
      <article class="or-spread ${i % 2 ? "flip" : ""}" data-cat="${g.cat}" style="--ac:${g.ac}">
        <div class="or-media" data-open="${i}" role="button" tabindex="0" aria-label="Open ${g.title} dossier">
          <span class="or-num">0${i + 1}</span>
          ${g.flagship ? '<span class="or-flag">Flagship</span>' : ""}
          <span class="or-soon"><i aria-hidden="true"></i>${g.status || "Coming Soon"}</span>
          ${g.photo ? `<img class="or-photo" src="${g.photo}" alt="" loading="lazy" decoding="async">` : ""}
          <img class="or-logo" src="${g.logo}" alt="${g.title}" loading="lazy" decoding="async">
        </div>
        <div class="or-copy">
          <span class="or-cat">${g.tag}</span>
          <h3>${g.title}</h3>
          <p>${g.pitch}</p>
          <div class="or-meta">
            <span>Genre<b>${g.genre}</b></span>
            <span>Players<b>${g.players}</b></span>
            <span>Status<b class="or-soon-txt">${g.status || "Coming Soon"}</b></span>
          </div>
          <div class="or-actions">
            <button type="button" class="hc-btn bone sm" data-open="${i}">Dossier <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-arrow"/></svg></button>
            <a class="hc-btn red sm steam" data-steam="list" href="https://store.steampowered.com/" target="_blank" rel="noopener noreferrer">Wishlist on Steam</a>
          </div>
        </div>
      </article>`).join("");

    /* Filter pills */
    const pills = $$("#orFilters .or-pill"), rows = $$("#orSpreads .or-spread");
    pills.forEach(p => p.addEventListener("click", () => {
      const f = p.dataset.filter;
      pills.forEach(x => x.classList.toggle("on", x === p));
      rows.forEach(el => el.classList.toggle("hidden", f !== "all" && el.dataset.cat !== f));
    }));

    host.addEventListener("click", e => {
      const op = e.target.closest("[data-open]");
      if (op) openDossier(+op.dataset.open);
    });
  }

  /* ---- Wire Dossier Modal cleanly ---- */
  function openDossier(i) {
    const g = GAMES[i], gdlg = $("#gdlg");
    if (!g || !gdlg) return;
    const med = $("#gdMedia");
    if (med) {
      med.innerHTML = `${g.photo ? `<img src="${g.photo}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.65)">` : ""}<img src="${g.logo}" alt="${g.title}" style="position:relative;z-index:2;width:100%;height:100%;object-fit:contain;padding:8%;mix-blend-mode:screen">`;
      med.style.position = "relative";
      med.style.background = `radial-gradient(60% 70% at 50% 50%, color-mix(in srgb, ${g.ac} 42%, transparent), transparent 75%), #050506`;
    }
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set("#gdTag", g.tag);
    set("#gdTitle", g.title);
    set("#gdDesc", g.desc);
    set("#gdGenre", g.genre);
    set("#gdPlayers", g.players);
    set("#gdStatus", g.status || "Coming Soon");
    gdlg.showModal();
  }
})();
