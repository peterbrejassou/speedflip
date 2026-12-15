#!/usr/bin/env bash
# Génère les visuels du Chrome Web Store (captures 1280×800, petite vignette
# 440×280, bannière 1400×560) en anglais et en français, à partir des modèles
# HTML de store/src. La fenêtre de réglages affichée est la vraie (popup.html),
# alimentée par une fausse API chrome.
set -euo pipefail

cd "$(dirname "$0")/.."
ROOT=$(pwd)
CHROME=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}

BUILD=$(mktemp -d)
trap 'rm -rf "$BUILD"' EXIT

cp -R store/src/. "$BUILD/"
cp -R content.css popup.css popup.js settings.js icons "$BUILD/"

for lang in en fr; do
  bun -e "
    const messages = await Bun.file('_locales/$lang/messages.json').json();
    const stub = \`window.chrome = {
      i18n: {
        getMessage: (name) => (\${JSON.stringify(messages)})[name]?.message ?? '',
        getUILanguage: () => '$lang',
      },
      storage: { sync: { get: async (defaults) => ({ ...defaults }), set: async () => {} } },
      tabs: { query: async () => [{ url: 'https://www.youtube.com/watch' }] },
    };\`;
    await Bun.write('$BUILD/stub-$lang.js', stub);
  "
  sed "s#<script src=\"settings.js\"></script>#<script src=\"stub-$lang.js\"></script><script src=\"settings.js\"></script>#" \
    popup.html > "$BUILD/popup-$lang.html"
done

render() { # page largeur hauteur langue sortie
  mkdir -p "$(dirname "$5")"
  "$CHROME" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --blink-settings=preferredColorScheme=1 --allow-file-access-from-files \
    --virtual-time-budget=8000 --window-size="$2,$3" \
    --screenshot="$ROOT/$5" "file://$BUILD/$1?lang=$4" 2>/dev/null
  echo "$5"
}

for lang in en fr; do
  render shot-1.html 1280 800 "$lang" "store/screenshots/$lang/1-shortcut.png"
  render shot-2.html 1280 800 "$lang" "store/screenshots/$lang/2-settings.png"
  render tile.html 440 280 "$lang" "store/promo/$lang/small-tile-440x280.png"
  render marquee.html 1400 560 "$lang" "store/promo/$lang/marquee-1400x560.png"
done
