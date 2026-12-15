# Publier SpeedFlip sur le Chrome Web Store

Tout ce qu'il faut pour remplir le tableau de bord développeur :
https://chrome.google.com/webstore/devconsole

## 1. Avant de commencer

- **Compte développeur** : inscription avec un compte Google, 5 $ à payer une seule fois.
- **Validation en deux étapes** : elle doit être activée sur ce compte Google, sinon la publication est bloquée.
- **Adresse de contact** : à renseigner et à confirmer dans l'onglet Compte.
- **Statut de professionnel (UE)** : choisir « non professionnel » si l'extension est gratuite et personnelle. Choisir « professionnel » si elle est publiée au nom d'une entreprise. L'adresse et le téléphone sont alors affichés publiquement.

## 2. Le paquet

```sh
bun run package
```

Le fichier à envoyer est `dist/speedflip-<version>.zip`. Pour une mise à jour, augmenter `version` dans `manifest.json` avant de refaire le zip.

## 3. Onglet « Fiche Play Store »

Le nom, le résumé et l'icône viennent du zip, dans les deux langues (`_locales`).

**Catégorie** : Outils (Tools)
**Langue par défaut** : anglais. Ajouter le français dans le menu des langues, puis remplir la description française et ajouter les visuels `fr`.

### Description (anglais)

```text
SpeedFlip switches the video you're watching to a faster speed with one key, and back again with the same key.

Press X during a video and it plays at ×2. Press X again and it returns to the speed it had before, whether that was ×1 or ×1.25. A small badge on the video shows when the fast speed is on.

SpeedFlip works on YouTube and on any website that plays HTML5 video, including players embedded in other pages.

SETTINGS
Click the SpeedFlip icon in the toolbar to:
• choose the shortcut key
• choose the fast speed: 1.25, 1.5, 1.75, 2, 2.5 or 3
• place the badge in a corner of the video, or hide it
• turn SpeedFlip off on the current site

The key does nothing while you type in a search box, a comment field or any other text field. Your settings follow you on every computer where you're signed in to Chrome.

PRIVACY
SpeedFlip doesn't collect any personal data and makes no network requests. Your settings are saved in Chrome's own storage.
```

### Description (français)

```text
SpeedFlip passe la vidéo que vous regardez en vitesse rapide d'une seule touche, et la ramène à sa vitesse d'origine avec la même touche.

Appuyez sur X pendant une vidéo : elle passe en ×2. Appuyez de nouveau : elle revient à la vitesse d'avant, que ce soit ×1 ou ×1,25. Un petit badge sur la vidéo indique quand la vitesse rapide est active.

SpeedFlip fonctionne sur YouTube et sur tous les sites qui diffusent des vidéos HTML5, y compris les lecteurs intégrés à d'autres pages.

RÉGLAGES
Cliquez sur l'icône SpeedFlip dans la barre d'outils pour :
• choisir la touche de raccourci
• choisir la vitesse rapide : 1,25, 1,5, 1,75, 2, 2,5 ou 3
• placer le badge dans un coin de la vidéo, ou le masquer
• désactiver SpeedFlip sur le site en cours

La touche n'a aucun effet pendant que vous écrivez dans une barre de recherche, un commentaire ou tout autre champ de texte. Vos réglages vous suivent sur tous les ordinateurs où vous êtes connecté à Chrome.

CONFIDENTIALITÉ
SpeedFlip ne collecte aucune donnée personnelle et ne fait aucune requête réseau. Vos réglages sont enregistrés dans le stockage de Chrome.
```

### Visuels

| Champ | Anglais | Français |
|---|---|---|
| Captures d'écran (1280×800) | `screenshots/en/1-shortcut.png`, `screenshots/en/2-settings.png` | `screenshots/fr/1-shortcut.png`, `screenshots/fr/2-settings.png` |
| Petite vignette promo (440×280), obligatoire | `promo/en/small-tile-440x280.png` | `promo/fr/small-tile-440x280.png` |
| Bannière (1400×560), facultative | `promo/en/marquee-1400x560.png` | `promo/fr/marquee-1400x560.png` |

Pour les refaire après une modification de l'interface : `bun run store-assets`. Les modèles sont dans `store/src`.

Les images de la vidéo viennent de *Big Buck Bunny* (© Blender Foundation, licence CC BY 3.0). Le crédit est inscrit sur les captures, comme la licence l'exige.

## 4. Onglet « Pratiques de confidentialité »

Les réponses sont à copier en anglais, la langue des examinateurs.

**Objectif unique (Single purpose)**

```text
SpeedFlip lets the user switch the video on the current page between its normal playback speed and a faster speed with a single keyboard key.
```

**Justification de `storage`**

```text
Saves the user's settings (shortcut key, fast speed, badge position and the list of sites where SpeedFlip is turned off) with chrome.storage.sync, so they persist and follow the user across devices.
```

**Justification de `scripting`**

```text
When SpeedFlip is installed or updated, chrome.scripting injects the extension's own content script and stylesheet into tabs that are already open, so the shortcut works right away without reloading those pages. Only files packaged with the extension are injected.
```

**Justification des autorisations d'hôte (`<all_urls>`)**

```text
The shortcut has to work on any website that plays HTML5 video (YouTube, Vimeo, online courses, news sites, embedded players), which can't be listed in advance. On each page, the content script only listens for the configured key and changes the playbackRate of the video element. It doesn't read page content and doesn't send any data. Host access is also used to re-inject the content script into open tabs after an update, and to read the current tab's hostname for the per-site on/off switch in the popup.
```

**Code distant (Remote code)** : « No, I am not using remote code ».

**Utilisation des données** : ne cocher aucune catégorie de données collectées. Cocher les trois déclarations :
- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

**URL des règles de confidentialité** :

```text
https://github.com/peterbrejassou/speedflip/blob/main/store/privacy-policy.md
```

SpeedFlip ne traite aucune donnée personnelle, donc ce champ n'est pas strictement exigé, mais il rassure les utilisateurs et les examinateurs.

**Site web et assistance** (onglet Fiche, facultatifs) :

```text
https://github.com/peterbrejassou/speedflip
https://github.com/peterbrejassou/speedflip/issues
```

## 5. Onglet « Distribution »

- **Paiement** : gratuit
- **Visibilité** : publique. Choisir « non répertoriée » pour d'abord la partager par lien sans qu'elle apparaisse dans les recherches.
- **Régions** : toutes

## 6. Envoi et examen

« Envoyer pour examen ». L'accès à tous les sites (`<all_urls>`) entraîne un examen plus approfondi, qui peut prendre plus longtemps que pour une extension limitée à quelques sites. Si Google demande des précisions, les justifications ci-dessus servent de base pour répondre.
