# LLM Chat Switcher

A browser extension that carries a conversation between LLM chat platforms and switches
between them from a single popup.

## Configuration

All platform definitions live in one place. `config.js` holds the URL patterns and content
script paths used at build time, `config-loader.js` exposes the same definitions to the
runtime for domain matching, and `build-manifest.js` generates `manifest.json` from
`config.js`. Adding or changing a platform means editing the config; the manifest, the
runtime matcher and the popup list all derive from it.

## Files

| Path | Role |
|---|---|
| `config.js` | Platform definitions used at build time |
| `config-loader.js` | Same definitions at runtime |
| `build-manifest.js` | Generates `manifest.json` |
| `background.js` | Service worker: tab routing and message passing |
| `content-scripts/` | Per-platform DOM extraction and injection |
| `popup.html`, `popup.js` | Switcher UI |

## Install for development

```bash
npm install
npm run build          # regenerates manifest.json from config.js
```

Then open `chrome://extensions`, enable Developer mode, and load the folder as an unpacked
extension.

## Additional documentation

`ARCHITECTURE.md`, `ADDING-PLATFORMS.md`, `CHAT-SWITCHING.md`, `ROLE-DETECTION.md`,
`TESTING.md`, `TROUBLESHOOTING.md`.
