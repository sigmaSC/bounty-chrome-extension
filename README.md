# Bounty Earnings Tracker — Chrome Extension

Chrome extension that tracks your bounty earnings across multiple wallet addresses. Shows total USDC earned, pending submissions, and a 7-day earnings trend chart. Uses the bounty board API. Full dark mode support.

## Features

- **Multi-wallet support** — Add unlimited wallet addresses to track
- **Real-time stats** — Total earned, pending submissions, bounty count
- **Earnings trend chart** — 7-day earnings visualization with hover data
- **Dark/Light mode** — Toggle between themes, preference saved locally
- **Local storage** — All data stored in chrome.storage, no API keys needed

## Install

1. Clone or download this repository
2. Open `chrome://extensions` in Chrome
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** and select this folder
5. Click the extension icon in the toolbar

## How It Works

The extension fetches bounty data from the public API at `https://bounty.owockibot.xyz/bounties` and filters by your tracked wallet addresses. It computes:

- **Earned**: Total USDC from completed/submitted bounties
- **Pending**: Count of bounties in submitted state
- **Chart**: Daily earnings over the past 7 days

No API keys required — uses the public bounty board API only.

## Files

| File | Description |
|------|-------------|
| `manifest.json` | Chrome extension manifest v3 |
| `popup.html` | Extension popup layout |
| `popup.js` | Core logic: fetch, compute stats, render chart |
| `styles.css` | Dark/light theme styles |
| `icon48.png` | Extension icon (48x48) |
| `icon128.png` | Extension icon (128x128) |

## License

MIT
