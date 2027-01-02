const CACHE = "formwheel-hub-v61-20270102-law-archive2";
const APP_SHELL = [
  "/Formwheel/assets/rank-timeline-analysis-ui.mjs",
  "/Formwheel/shared/rank-timeline-analysis.mjs",
  "/Formwheel/assets/hub-experience.mjs?v=1",
  "/Formwheel/shared/hub-experience-core.mjs",
  "/Formwheel/",
  "/Formwheel/index.html",
  "/Formwheel/offline.html",
  "/Formwheel/profile.html",
  "/Formwheel/manifest.json",
  "/Formwheel/assets/styles.css",
  "/Formwheel/assets/app.js",
  "/Formwheel/assets/settings-lens.js?v=20270101-thumbnails",
  "/Formwheel/assets/settings-search.js?v=20270101-thumbnails",
  "/Formwheel/assets/hub-auction-owners.mjs?v=4",
  "/Formwheel/assets/predict-ownership.mjs?v=2",
  "/Formwheel/shared/settings-state.js?v=20261231-color-vision",
  "/Formwheel/assets/hub-play-first.css?v=20270102-choice-tray-compact",
  "/Formwheel/assets/app.js?v=20270102-law-archive2",
  "/Formwheel/shared/formwheel-i18n.js?v=20270102-law-archive2",
  "/Formwheel/assets/hub-visit-bridge.js",
  "/Formwheel/assets/hub-visit-bridge.js?v=20270101-guest-scope",
  "/Formwheel/shared/account-theme-sync.js?v=20270101-guest-scope",
  "/Formwheel/assets/home.css",
  "/Formwheel/assets/home.css?v=20270101-auth-flow",
  "/Formwheel/assets/home.js",
  "/Formwheel/assets/spotlight.js",
  "/Formwheel/assets/random-match.js",
  "/Formwheel/assets/id-core.js",
  "/Formwheel/assets/id-core.js?v=20270101-auth-flow",
  "/Formwheel/assets/hub-play-first.js?v=20270101-all-thumbnails",
  "/Formwheel/assets/profile.js",
  "/Formwheel/assets/profile.js?v=20270101-loadguard",
  "/Formwheel/assets/formwheel-favicon.svg"
];
// Local game dependencies: cache exact versioned URLs so a first offline visit works.
const OFFLINE_ASSETS = [
  "/Formwheel/stack.html",
  "/Formwheel/assets/stack.css?v=1",
  "/Formwheel/assets/stack-ui.mjs?v=1",
  "/Formwheel/assets/stack-core.mjs",
  "/Formwheel/shared/form-rank-tracker.mjs?v=20270102-stack",
  "/Formwheel/slide.html",
  "/Formwheel/assets/slide.css?v=1",
  "/Formwheel/assets/slide-ui.mjs?v=2",
  "/Formwheel/assets/slide-core.mjs",
  "/Formwheel/assets/slide-levels.mjs",
  "/Formwheel/law.html",
  "/Formwheel/echo.html",
  "/Formwheel/assets/echo-ui.mjs?v=20270101-realtime",
  "/Formwheel/assets/echo-core.mjs?v=20270101-realtime",
  "/Formwheel/assets/echo.css?v=20270101-legend",
  "/Formwheel/assets/law.css?v=20270102-law-duel",
  "/Formwheel/assets/law-core.mjs?v=20261230-workstation",
  "/Formwheel/assets/law-ui.mjs?v=20270102-archive2",
  "/Formwheel/assets/law-conditional-core.mjs?v=20261230-streakchain",
  "/Formwheel/assets/law-campaign.mjs?v=20270102-archive2",
  "/Formwheel/assets/law-expansion.mjs?v=20270102-archive2",
  "/Formwheel/shared/form-rank-tracker.mjs?v=20261230-law",
  "/Formwheel/code-blocks.html",
  "/Formwheel/assets/code-blocks.css?v=5",
  "/Formwheel/assets/code-blocks-ui.mjs?v=6",
  "/Formwheel/assets/code-blocks-js.mjs?v=1",
  "/Formwheel/assets/code-blocks-core.mjs?v=4",
  "/Formwheel/assets/code-blocks-world.mjs?v=4",
  "/Formwheel/assets/code-blocks-account.mjs?v=3",
  "/Formwheel/assets/grid-signal-ui.mjs?v=20270101-group-recovery",
  "/Formwheel/assets/stage-challenge.mjs?v=2",
  "/Formwheel/assets/form-result-card.mjs?v=2",
  "/Formwheel/assets/grid-expedition.mjs?v=20261229-grid-free-layout",
  "/Formwheel/assets/grid-lab.mjs?v=20261229-grid-free-layout",
  "/Formwheel/assets/grid-lab-worker.mjs?v=20261229-grid-free-layout",
  "/Formwheel/assets/grid-decoy.mjs?v=20261229-grid-free-layout",
  "/Formwheel/assets/spectrum-split.mjs?v=20261229",
  "/Formwheel/shared/spectrum-split.mjs",
  "/Formwheel/assets/double-beam.mjs?v=20261229",
  "/Formwheel/shared/double-beam.mjs?v=20261229",
  "/Formwheel/shared/form-signal.js?v=091",
  // The GENESIS launcher is a dependency of the linked challenge, not a standalone game.
  "/Formwheel/genesis.html",
  "/Formwheel/shared/form-genesis.js",
  "/Formwheel/shared/form-genesis.js?v=20261228-chain",
  "/Formwheel/shared/form-playback.js?v=20261222",
  "/Formwheel/shared/share-card-v2.js?v=20261123",
  "/Formwheel/shared/game-discovery.js?v=20261124",
  "/Formwheel/shared/edu-ecosystem.js?v=20261219",
  "/Formwheel/shared/form-world.js",
  "/Formwheel/shared/direct-visitor.js?v=20261218-country",
  "/Formwheel/shared/form-rank-tracker.mjs",
  "/Formwheel/shared/form-rank-tracker.mjs?v=20261229-a21",
  "/Formwheel/shared/form-rank-core.mjs",
  "/Formwheel/shared/visitor-time.js",
  "/Formwheel/shared/project-stay.mjs",
  "/Formwheel/shared/project-stay.mjs?v=20261229-a21"
];
// Fully local, single-file game pages. Optional online features may remain unavailable.
const OFFLINE_GAMES = [
  "/Formwheel/dual-orbit.html",
  "/Formwheel/polyrhythm.html",
  "/Formwheel/afterbeat.html",
  "/Formwheel/optical-chaos.html",
  "/Formwheel/sudoku.html",
  "/Formwheel/holdem.html",
  "/Formwheel/loop.html",
  "/Formwheel/grid.html"
];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(async cache => {
    // Keep the essential offline shell reliable even when one game cannot be downloaded.
    await cache.addAll(APP_SHELL);
    await Promise.all([...OFFLINE_GAMES, ...OFFLINE_ASSETS].map(path =>
      cache.add(path).catch(error => console.warn("[Formwheel offline] Could not cache", path, error))
    ));
  }));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith("formwheel-hub-") && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith("/Formwheel/")) return;
  // Network first keeps deployed assets fresh; cache fallback makes saved pages usable offline.
  // Restrict this to static assets; never cache Firebase/API responses.
  if (request.mode !== "navigate" && /^\/Formwheel\/(assets|shared)\/.+\.(m?js|css|svg|png|webp|woff2?)$/.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE).catch(() => null);
      try {
        const response = await fetch(request);
        if (response.ok && cache) {
          const copy = response.clone();
          event.waitUntil(cache.put(request, copy).catch(() => {}));
        }
        return response;
      } catch (error) {
        const cached = cache && (await cache.match(request) ||
          (APP_SHELL.includes(url.pathname) ? await cache.match(url.pathname) : undefined));
        if (cached) return cached;
        throw error;
      }
    })());
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(fetch(request, {cache: 'no-cache'}).then(response => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {}));
      }
      return response;
    }).catch(async () => {
      const cache = await caches.open(CACHE).catch(() => null);
      const match = async key => cache ? cache.match(key).catch(() => undefined) : undefined;
      // Show the offline game chooser automatically when opening the hub without a connection.
      if (url.pathname === "/Formwheel/" || url.pathname === "/Formwheel/index.html") {
        const offlineHome = await match("/Formwheel/offline.html");
        if (offlineHome) return offlineHome;
      }
      const cached = await match(request) || await match(url.pathname);
      if (cached) return cached;
      if (url.pathname === "/Formwheel/" || url.pathname === "/Formwheel/index.html") {
        const home = await match("/Formwheel/index.html");
        if (home) return home;
      }
      const offline = await match('/Formwheel/offline.html');
      if (offline) return offline;
      return new Response('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>연결 확인 | Formwheel</title><h1>인터넷 연결을 확인해 주세요</h1><p>이 페이지는 아직 기기에 저장되지 않았어요. 연결 후 다시 시도해 주세요.</p><button onclick="location.reload()">다시 시도</button> <a href="/Formwheel/">허브로 이동</a></html>', {
        status: 503,
        headers: {"Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store"}
      });
    }));
  }
});
