// Réglages partagés entre le content script et la fenêtre de réglages.
// Chargé comme script classique. `var` plutôt que `const` : le fichier peut
// être réinjecté dans un onglet après une mise à jour de l'extension, et une
// seconde déclaration `const` y lèverait une erreur.

var SPEEDFLIP_DEFAULTS = Object.freeze({
  key: 'KeyX', // KeyboardEvent.code : position physique, indépendante de la disposition.
  keyLabel: 'X', // Libellé affiché, capturé avec la disposition de l'utilisateur.
  speed: 2,
  badge: 'top-right', // top-left | top-right | bottom-left | bottom-right | off
  disabledSites: [],
});

var SPEEDFLIP_SPEEDS = Object.freeze([1.25, 1.5, 1.75, 2, 2.5, 3]);

var SPEEDFLIP_BADGE_POSITIONS = Object.freeze(['top-left', 'top-right', 'bottom-left', 'bottom-right']);

function speedflipFormatRate(rate) {
  return new Intl.NumberFormat(chrome.i18n.getUILanguage()).format(rate);
}

// youtube.com et www.youtube.com désignent le même site.
function speedflipSiteOf(hostname) {
  return hostname.replace(/^www\./, '');
}
