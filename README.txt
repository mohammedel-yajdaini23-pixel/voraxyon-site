STUDIO VORAXYON - WEBSITE SETUP
=================================

FILES
  index.html      page content
  css/style.css   the whole theme (colors are variables at the top of :root)
  js/main.js      all effects, transitions, slider, filters, dialogs, Duel game
  fonts/          Archivo + Hanken Grotesk, self-hosted (no Google Fonts needed)
  img/            game logos

1. SET YOUR LINKS (ONE PLACE)
   Open index.html and find "const CONFIG = {" near the bottom.
   - steamGamesUrl / steamFeaturedUrl : every Steam button updates automatically
   - epicUrl, psUrl, xboxUrl          : empty = button shows "coming soon"
   - discordUrl, youtubeUrl, tiktokUrl, xUrl, instagramUrl : same
   Fill a link in and that button becomes a real link on its own.

2. ADD YOUR TRAILER
   Find data-trailer="" in index.html (the big KANDISHA frame) and paste a
   YouTube embed link (https://www.youtube.com/embed/VIDEO_ID) or a local video
   file (trailer.mp4).

3. GAMES (6)
   Edit the GAMES list at the top of js/replace.js (title, text, image, glow color). The hero tabs and the list update from it.
   Mouse effects: js/fx.js (tilt, magnetic, parallax) + js/main.js (blade trail, fog, cursor labels).

3a. AAA LAYER (js/aaa.js)
   WebGL hero with shader transitions, smooth scrolling (js/lenis.min.js), title scramble, image reveals.
   Needs to be served over http(s) (any host works). Opened as a local file, the hero falls back to the normal version.

3a2. AAA LAYER 2 (js/aaa2.js)
   Ember particles that react to the mouse. (Sound was removed.)

3a2b. ULTRA MODE (header button, js/aaa.js + js/aaa2.js)
   Flagship graphics option for desktop. Off by default, remembered per visitor (localStorage key "vxultra").
   When on: hero shader adds bloom, drifting volumetric fog, anamorphic light streak, cinematic color grade,
   stronger chromatic aberration, heavier film grain and vignette; render resolution goes up to 2x;
   embers triple (90 -> 260) and glow brighter; a soft light follows the cursor across the whole page.
   Fades in/out smoothly. The button only appears when WebGL works (not on phones, Save-Data, or reduced motion).

3a3. PHONE LAYER (js/aaa3.js)
   Swipe the hero between games, finger/tilt parallax, tap ripples, haptic ticks, swipeable tab row, embers.

3a4. NEWSLETTER
   Without a form service, Sign up opens the visitor's mail app (to contact@voraxyon.com).
   For real automatic sign-ups: create a free form at formspree.io (or Buttondown/MailerLite) and paste its URL into newsletterUrl in index.html.

3a5. FLAGSHIP PANEL (index.html #flagships, js/flagships.js, end of css/replace.css)
   Big full-width cinematic panel for Kandisha: Part I and Murim Login, right under the hero.
   Blade-cut transition: a slash draws across, the current scene is cut in two along it, the halves fall apart
   and the other game is revealed (with a screen shake and flash). The cut direction alternates each time.
   Auto-plays every 8s while visible (pauses on hover/focus), click the 01/02 tabs, use Left/Right arrow keys, or swipe on phones.
   Edit the text/images directly in the two <article class="fl-slide"> blocks. Steam buttons use CONFIG.steamFeaturedUrl.
   Ultra mode makes the mouse parallax stronger and the slash glow brighter. Reduced-motion visitors get an instant swap.

3a6. LOGO LIGHT LAYER (css/logos.css + js/logos.js)
   Every game spread gets: a pulsing bloom copy of its logo, slow rotating light rays in the game colour, a glint that sweeps
   across the logo shape, a particle canvas per game (Kandisha embers, Proptour confetti, Mosquito green sparks, Classroom chalk
   dust, Last Crumb crumbs, Murim rain + red sparks) and a soft ambient light on the page that changes colour with the game on screen.
   Hover speeds up the glint and brightens the bloom. Particles only run while visible; reduced-motion and .lite turn them off.
   Tweak particle themes at the top of js/logos.js (THEMES). Light strength lives in css/logos.css.

LOGOS (new AAA set)
   img/game-1..8.jpg are black-background logos for the site. Masters (SVG + transparent PNG) are in the logos/ folder:
   kandisha-part-1, proptour, i-hate-mosquito, classroom, the-last-crumb, murim-login.

3b. CHANGE THE LOOK
   css/style.css, top of :root:
     --blue / --blue-hi / --blue-lo   main accent (soft steel blue)
     --amber                          highlight badges
   Each game has its own glow color: style="--c:#RRGGBB" on its card in
   index.html and data-glow="#RRGGBB".

Test locally with any static server, e.g.  python3 -m http.server
(opening index.html directly also works).

5. CURSOR
   img/cursor.svg (+ cursor.png, cursor@2x.png) is the arrow cursor. The hotspot
   is set in css/style.css ("4 3" = x y of the tip). Replace the PNGs to change it.

6. TEASER VIDEO
   media/trailer.mp4 (+ trailer.webm fallback, poster.jpg) is a 22s studio teaser made from
   your own art (no gameplay). To use your real Kandisha trailer later, paste its YouTube
   embed link or file path into data-trailer="" on #trailerBtn in index.html.
   img/og.jpg is the share image used by Discord/X/WhatsApp previews.

LOGOS
   img/game-1.jpg = new Kandisha logo (black background so it blends over art). Master files (SVG + transparent PNG) are delivered separately in the logos folder.
