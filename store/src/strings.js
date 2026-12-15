// Textes des visuels du store, par langue (?lang=en ou ?lang=fr).
const STRINGS = {
  en: {
    shot1Title: 'Press <kbd>X</kbd> to watch at ×2',
    shot1Text: 'Press it again to go back to the speed you had.',
    shot2Title: 'Your key, your speed',
    shot2Text:
      'Choose the shortcut and the speed, put the badge where you like, and turn SpeedFlip off on any site.',
    tagline: 'One key to speed up any video',
    credit: 'Big Buck Bunny © Blender Foundation · CC BY 3.0',
  },
  fr: {
    shot1Title: 'Appuyez sur <kbd>X</kbd> pour passer en ×2',
    shot1Text: "Appuyez de nouveau pour revenir à la vitesse d'avant.",
    shot2Title: 'Votre touche, votre vitesse',
    shot2Text:
      'Choisissez la touche et la vitesse, placez le badge où vous voulez et désactivez SpeedFlip sur les sites de votre choix.',
    tagline: "Une touche pour accélérer n'importe quelle vidéo",
    credit: 'Big Buck Bunny © Blender Foundation · CC BY 3.0',
  },
};

const LANG = new URLSearchParams(location.search).get('lang') === 'fr' ? 'fr' : 'en';
document.documentElement.lang = LANG;

for (const el of document.querySelectorAll('[data-text]')) {
  el.innerHTML = STRINGS[LANG][el.dataset.text];
}

const popup = document.querySelector('[data-popup]');
if (popup) popup.src = `popup-${LANG}.html`;
