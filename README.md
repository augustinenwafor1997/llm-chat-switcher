# LLM Chat Switcher

A browser extension for moving a conversation between LLM chat platforms without
retyping it, and for jumping between the same set of platforms from one popup.

## Why it is built this way

Supporting N platforms normally means editing N places every time one of them changes a
URL: the manifest's `content_scripts` matches, the runtime domain matcher, and the popup
list. This extension keeps **one platform definition** and derives all three from it.

```
config.js  (build-time)          config-loader.js  (runtime)
  platform definitions             same definitions
  URL patterns                     domain matching
  content script paths             helper functions
       |                                  |
       v                                  v
 build-manifest.js                     popup.js
       |
       v
  manifest.json  (generated, not hand-edited)
```

Adding a platform is a config edit. Nothing else changes.

## Layout

| Path | Role |
|---|---|
| `config.js` | Build-time platform definitions - the single source of truth |
| `config-loader.js` | Runtime view of the same definitions |
| `build-manifest.js` | Generates `manifest.json` from `config.js` |
| `background.js` | Service worker: tab routing and message passing |
| `content-scripts/` | Per-platform DOM extraction and injection |
| `popup.html` / `popup.js` | Switcher UI |

## Install (development)

```bash
npm install
npm run build          # regenerates manifest.json from config.js
```

Then load the folder as an unpacked extension at `chrome://extensions`
(Developer mode on -> Load unpacked).

## Further reading

`ARCHITECTURE.md`, `ADDING-PLATFORMS.md`, `CHAT-SWITCHING.md`, `ROLE-DETECTION.md`,
`TESTING.md`, `TROUBLESHOOTING.md`.
