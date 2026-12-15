'use strict';

const t = (name) => chrome.i18n.getMessage(name);

const keyButton = document.getElementById('key-button');
const keyLabel = document.getElementById('key-label');
const keyAction = document.getElementById('key-action');
const keyNote = document.getElementById('key-note');
const speedsGroup = document.getElementById('speeds');
const badgesGroup = document.getElementById('badges');
const siteRow = document.getElementById('site');
const siteName = document.getElementById('site-name');
const siteToggle = document.getElementById('site-toggle');

const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Fn']);
const IGNORED_KEYS = new Set(['Process', 'Dead', 'Unidentified']);
const ARROWS = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };

// Touches déjà utilisées par les lecteurs vidéo, YouTube en tête.
// Les lettres et la ponctuation se comparent au libellé (ce que la touche
// écrit), le reste à la position physique.
const CONFLICT_CODES = /^(Space|Arrow(Left|Right|Up|Down)|Digit\d|Numpad\d|Home|End|Enter|Backspace)$/;
const CONFLICT_LABELS = new Set(['K', 'J', 'L', 'F', 'M', 'C', 'I', 'T', ',', '.', '<', '>', '/', '+', '-']);

const BADGE_LABELS = {
  'top-left': 'badgeTopLeft',
  'top-right': 'badgeTopRight',
  'bottom-left': 'badgeBottomLeft',
  'bottom-right': 'badgeBottomRight',
};

let settings = { ...SPEEDFLIP_DEFAULTS };
let listening = false;
let modifierHint = false;

// --- Textes --------------------------------------------------------------------

document.documentElement.lang = chrome.i18n.getUILanguage();
for (const el of document.querySelectorAll('[data-i18n]')) {
  el.textContent = t(el.dataset.i18n);
}

// --- Choix segmentés -----------------------------------------------------------

function renderSegmented(container, name, options, current, onChange) {
  container.replaceChildren(
    ...options.flatMap(({ value, content, label }) => {
      const id = `${name}-${String(value).replace('.', '-')}`;

      const input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.id = id;
      input.value = String(value);
      input.checked = value === current;
      input.addEventListener('change', () => onChange(value));

      const labelEl = document.createElement('label');
      labelEl.htmlFor = id;
      labelEl.title = label;
      labelEl.setAttribute('aria-label', label);
      labelEl.append(content);

      return [input, labelEl];
    }),
  );
}

function save(changes) {
  Object.assign(settings, changes);
  chrome.storage.sync.set(changes);
}

// --- Site courant --------------------------------------------------------------

async function initSite() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let url;
  try {
    url = new URL(tab?.url);
  } catch {
    return;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const site = speedflipSiteOf(url.hostname);
  siteName.textContent = site;
  siteToggle.checked = !settings.disabledSites.includes(site);
  siteRow.hidden = false;

  siteToggle.addEventListener('change', () => {
    const others = settings.disabledSites.filter((s) => s !== site);
    save({ disabledSites: siteToggle.checked ? others : [...others, site] });
  });
}

// --- Touche --------------------------------------------------------------------

function labelFor(event) {
  if (event.code === 'Space') return t('keySpace');
  if (ARROWS[event.key]) return ARROWS[event.key];
  if (event.key.length === 1) return event.key.toUpperCase();
  if (event.key && !IGNORED_KEYS.has(event.key)) return event.key;
  return event.code.replace(/^(Key|Digit)/, '');
}

function hasConflict() {
  return CONFLICT_CODES.test(settings.key) || CONFLICT_LABELS.has(settings.keyLabel);
}

function renderKey() {
  keyButton.setAttribute('aria-pressed', String(listening));
  keyLabel.textContent = listening ? t('shortcutListening') : settings.keyLabel;
  keyAction.textContent = listening ? t('shortcutCancelHint') : t('shortcutChange');

  if (listening) {
    keyNote.textContent = modifierHint ? t('shortcutModifierHint') : '';
  } else {
    keyNote.textContent = hasConflict() ? t('shortcutConflict') : '';
  }
}

function stopListening() {
  listening = false;
  modifierHint = false;
  renderKey();
}

keyButton.addEventListener('click', () => {
  listening = !listening;
  modifierHint = false;
  renderKey();
});

keyButton.addEventListener('blur', stopListening);

document.addEventListener(
  'keydown',
  (event) => {
    if (!listening) return;

    // Tab garde son rôle de navigation : il annule la capture.
    if (event.key === 'Tab') {
      stopListening();
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (event.key === 'Escape') {
      stopListening();
      return;
    }
    if (MODIFIER_KEYS.has(event.key) || IGNORED_KEYS.has(event.key)) return;

    // Le raccourci est une touche seule : une combinaison ne déclencherait jamais.
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
      modifierHint = true;
      renderKey();
      return;
    }

    save({ key: event.code, keyLabel: labelFor(event) });
    stopListening();
  },
  true,
);

// --- Vitesse et badge ----------------------------------------------------------

function cornerIcon(position) {
  const [vertical, horizontal] = position.split('-');
  const x = horizontal === 'left' ? 3 : 13;
  const y = vertical === 'top' ? 3 : 9;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 22 16');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '16');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <rect x="0.75" y="0.75" width="20.5" height="14.5" rx="2.25" fill="none" stroke="currentColor" stroke-width="1.5"/>
    <rect x="${x}" y="${y}" width="6" height="4" rx="1" fill="currentColor"/>`;
  return svg;
}

function renderOptions() {
  renderSegmented(
    speedsGroup,
    'speed',
    SPEEDFLIP_SPEEDS.map((speed) => ({
      value: speed,
      content: speedflipFormatRate(speed),
      label: `×${speedflipFormatRate(speed)}`,
    })),
    settings.speed,
    (speed) => save({ speed }),
  );

  renderSegmented(
    badgesGroup,
    'badge',
    [
      ...SPEEDFLIP_BADGE_POSITIONS.map((position) => ({
        value: position,
        content: cornerIcon(position),
        label: t(BADGE_LABELS[position]),
      })),
      { value: 'off', content: t('badgeOff'), label: t('badgeOff') },
    ],
    settings.badge,
    (badge) => save({ badge }),
  );
}

// --- Démarrage -----------------------------------------------------------------

chrome.storage.sync.get(SPEEDFLIP_DEFAULTS).then((stored) => {
  settings = stored;
  renderKey();
  renderOptions();
  initSite();
});
