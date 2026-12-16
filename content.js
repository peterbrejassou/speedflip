(() => {
  'use strict';

  const NORMAL_RATE = 1;
  const INDICATOR_ID = 'speedflip-indicator';
  const TAKEOVER_EVENT = 'speedflip:takeover';
  const FLASH_DURATION = 1000;
  const OFFSET = 12;

  // Après une mise à jour, l'extension réinjecte ce script dans les onglets
  // ouverts : on demande à l'ancienne copie de s'arrêter, sinon les deux
  // basculeraient la vitesse à chaque appui et s'annuleraient.
  document.dispatchEvent(new CustomEvent(TAKEOVER_EVENT));

  const lifetime = new AbortController();
  const { signal } = lifetime;

  let settings = { ...SPEEDFLIP_DEFAULTS };
  let indicator = null;
  let trackedVideo = null;
  let flashTimer = null;
  let repositionScheduled = false;

  // Vitesse de chaque vidéo avant le passage en vitesse rapide.
  const baseRates = new WeakMap();

  const site = (() => {
    // Dans une iframe (lecteur intégré), c'est le site de l'onglet qui compte.
    const origins = location.ancestorOrigins;
    try {
      const top = origins?.length ? origins[origins.length - 1] : location.origin;
      return speedflipSiteOf(new URL(top).hostname);
    } catch {
      return speedflipSiteOf(location.hostname);
    }
  })();

  // --- Cycle de vie ----------------------------------------------------------

  function teardown() {
    lifetime.abort();
    clearTimeout(flashTimer);
    indicator?.remove();
    try {
      chrome.storage.onChanged.removeListener(onSettingsChanged);
    } catch {
      // Contexte de l'extension déjà invalidé.
    }
  }

  document.addEventListener(TAKEOVER_EVENT, teardown, { once: true, signal });

  // Extension désactivée ou désinstallée sans réinjection : ce script est orphelin.
  const isOrphaned = () => !chrome.runtime?.id;

  // --- Réglages --------------------------------------------------------------

  chrome.storage.sync.get(SPEEDFLIP_DEFAULTS).then((stored) => {
    settings = stored;
    render();
  });

  function onSettingsChanged(changes, area) {
    if (area !== 'sync') return;

    const previousSpeed = settings.speed;
    for (const [name, { newValue }] of Object.entries(changes)) {
      settings[name] = newValue ?? SPEEDFLIP_DEFAULTS[name];
    }

    // Si la vidéo est en vitesse rapide, elle passe directement à la nouvelle.
    if (trackedVideo && settings.speed !== previousSpeed && trackedVideo.playbackRate === previousSpeed) {
      trackedVideo.playbackRate = settings.speed;
    }
    render();
  }

  chrome.storage.onChanged.addListener(onSettingsChanged);

  // --- Détection de saisie ---------------------------------------------------

  function isEditable(el) {
    if (!(el instanceof Element)) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  function isTyping(event) {
    // composedPath()[0] traverse les shadow DOM pour trouver la vraie cible.
    if (isEditable(event.composedPath()[0])) return true;

    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    return isEditable(active);
  }

  // --- Choix de la vidéo -----------------------------------------------------

  function area(video) {
    const rect = video.getBoundingClientRect();
    return rect.width * rect.height;
  }

  function findVideo() {
    const videos = [...document.querySelectorAll('video')].filter((v) => area(v) > 0);
    if (videos.length === 0) return null;

    // Priorité à la vidéo en cours de lecture, sinon la plus grande visible.
    const playing = videos.filter((v) => !v.paused && !v.ended);
    const candidates = playing.length > 0 ? playing : videos;
    return candidates.reduce((a, b) => (area(a) >= area(b) ? a : b));
  }

  // --- Indicateur ------------------------------------------------------------

  function getIndicator() {
    if (!indicator) {
      indicator = document.createElement('div');
      indicator.id = INDICATOR_ID;
    }
    return indicator;
  }

  let wantVisible = false;

  function hide(el) {
    wantVisible = false;
    el.removeAttribute('data-visible');
  }

  function render() {
    const el = getIndicator();
    const video = trackedVideo;

    if (settings.badge === 'off' || !video || !video.isConnected) {
      hide(el);
      return;
    }

    // Badge permanent en vitesse rapide, bref rappel au retour.
    const isFast = video.playbackRate === settings.speed;
    if (!isFast && !flashTimer) {
      hide(el);
      return;
    }

    el.textContent = `×${speedflipFormatRate(video.playbackRate)}`;
    el.toggleAttribute('data-return', !isFast);
    el.dataset.pos = settings.badge;

    // YouTube : on s'accroche au conteneur du lecteur, qui suit la vidéo
    // y compris en plein écran et en mode cinéma. Le placement est en CSS.
    const ytPlayer = video.closest('.html5-video-player');
    if (ytPlayer) {
      if (el.parentNode !== ytPlayer) ytPlayer.appendChild(el);
      el.dataset.host = 'youtube';
      el.style.removeProperty('top');
      el.style.removeProperty('left');
      el.style.removeProperty('transform');
    } else {
      // Autres sites : position fixe calculée sur le rectangle de la vidéo.
      const fullscreen = document.fullscreenElement;
      const host = fullscreen && fullscreen !== video && fullscreen.contains(video)
        ? fullscreen
        : document.body;
      if (el.parentNode !== host) host.appendChild(el);
      el.dataset.host = 'page';

      const rect = video.getBoundingClientRect();
      const [vertical, horizontal] = settings.badge.split('-');
      const top = vertical === 'top' ? rect.top + OFFSET : rect.bottom - OFFSET;
      const left = horizontal === 'left' ? rect.left + OFFSET : rect.right - OFFSET;
      const shiftX = horizontal === 'right' ? '-100%' : '0';
      const shiftY = vertical === 'bottom' ? '-100%' : '0';
      el.style.setProperty('top', `${top}px`);
      el.style.setProperty('left', `${left}px`);
      el.style.setProperty('transform', `translate(${shiftX}, ${shiftY})`);
    }

    // Laisse le navigateur placer le badge avant de lancer la transition.
    wantVisible = true;
    if (!el.hasAttribute('data-visible')) {
      requestAnimationFrame(() => {
        if (wantVisible) el.setAttribute('data-visible', '');
      });
    }
  }

  function flash() {
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
      flashTimer = null;
      render();
    }, FLASH_DURATION);
  }

  function scheduleRender() {
    if (repositionScheduled || !trackedVideo) return;
    repositionScheduled = true;
    requestAnimationFrame(() => {
      repositionScheduled = false;
      render();
    });
  }

  // --- Bascule ---------------------------------------------------------------

  function toggle(video) {
    if (video.playbackRate === settings.speed) {
      const base = baseRates.get(video) ?? NORMAL_RATE;
      video.playbackRate = base === settings.speed ? NORMAL_RATE : base;
      flash();
    } else {
      baseRates.set(video, video.playbackRate);
      clearTimeout(flashTimer);
      flashTimer = null;
      video.playbackRate = settings.speed;
    }
    trackedVideo = video;
    render();
  }

  // --- Événements ------------------------------------------------------------

  window.addEventListener(
    'keydown',
    (event) => {
      if (event.code !== settings.key || event.repeat) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (isOrphaned()) {
        teardown();
        return;
      }
      if (settings.disabledSites.includes(site)) return;
      if (isTyping(event)) return;

      const video = findVideo();
      if (!video) return;

      event.preventDefault();
      event.stopPropagation();
      toggle(video);
    },
    { capture: true, signal },
  );

  // Garde l'indicateur synchro si la vitesse change ailleurs (menu YouTube,
  // changement de vidéo…). Ces événements ne remontent pas, d'où la capture.
  document.addEventListener(
    'ratechange',
    (event) => {
      if (event.target === trackedVideo) render();
    },
    { capture: true, signal },
  );

  // Nouvelle vidéo chargée dans le même lecteur : le navigateur remet la
  // vitesse à ×1 sans déclencher `ratechange`. On oublie la vitesse d'origine
  // de la précédente et on met le badge à jour. YouTube ne déclenche parfois
  // que `emptied`, d'où les deux événements.
  function onSourceChange(event) {
    baseRates.delete(event.target);
    if (event.target !== trackedVideo) return;
    clearTimeout(flashTimer);
    flashTimer = null;
    render();
  }

  document.addEventListener('emptied', onSourceChange, { capture: true, signal });
  document.addEventListener('loadstart', onSourceChange, { capture: true, signal });

  window.addEventListener('scroll', scheduleRender, { capture: true, passive: true, signal });
  window.addEventListener('resize', scheduleRender, { passive: true, signal });
  document.addEventListener('fullscreenchange', scheduleRender, { signal });
})();
