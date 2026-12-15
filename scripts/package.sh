#!/usr/bin/env bash
# Crée le zip à envoyer sur le Chrome Web Store : dist/speedflip-<version>.zip
# N'y met que les fichiers de l'extension (pas store/, scripts/, icon.svg…).
set -euo pipefail

cd "$(dirname "$0")/.."

FILES=(
  manifest.json
  background.js
  settings.js
  content.js
  content.css
  popup.html
  popup.css
  popup.js
  icons/icon-16.png
  icons/icon-32.png
  icons/icon-48.png
  icons/icon-128.png
  _locales/en/messages.json
  _locales/fr/messages.json
)

# Vérifie que les JSON sont valides et que chaque fichier existe.
for f in manifest.json _locales/*/messages.json; do
  bun -e "JSON.parse(await Bun.file('$f').text())" || { echo "JSON invalide : $f" >&2; exit 1; }
done
for f in "${FILES[@]}"; do
  [[ -f "$f" ]] || { echo "Fichier manquant : $f" >&2; exit 1; }
done

VERSION=$(bun -e "console.log((await Bun.file('manifest.json').json()).version)")
OUT="dist/speedflip-${VERSION}.zip"

mkdir -p dist
rm -f "$OUT"
zip -q -X "$OUT" "${FILES[@]}"

echo "$OUT"
unzip -l "$OUT" | tail -n +4 | sed '$d' | sed '$d' | awk '{print "  " $4}'
