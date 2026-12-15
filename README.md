# SpeedFlip

Chrome extension that switches the video you're watching to a faster speed with one key, and back with the same key.

![SpeedFlip](store/screenshots/en/1-shortcut.png)

- Press **X** during a video: it plays at **×2**. Press it again: it returns to the speed it had before.
- Works on YouTube and on any site that plays HTML5 video, including embedded players.
- Settings (toolbar icon): shortcut key, fast speed (1.25 to 3), badge position, per-site on/off switch.
- The key is ignored while typing in a text field.
- No data collection, no network requests. See the [privacy policy](https://peterbrejassou.github.io/speedflip/privacy.html).

## Install from source

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and select this folder.

## Project layout

| Path | Role |
|---|---|
| `manifest.json` | Manifest V3 |
| `content.js`, `content.css` | Shortcut handling and the speed badge on the page |
| `popup.html`, `popup.css`, `popup.js` | Settings window |
| `settings.js` | Defaults shared by the content script and the popup |
| `background.js` | Injects the content script into open tabs on install and update |
| `_locales/` | English and French texts |
| `store/` | Chrome Web Store listing and visuals |
| `docs/` | Privacy policy, published with GitHub Pages |

## Scripts

Requires [Bun](https://bun.sh).

```sh
bun run package       # builds dist/speedflip-<version>.zip for the Chrome Web Store
bun run store-assets  # renders the store screenshots and promo tiles (needs Google Chrome)
```

## Credits

Video frames in the store visuals: *Big Buck Bunny* © Blender Foundation, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

## License

[MIT](LICENSE)
