# Antigravity Wrapped

**Your Antigravity year in review, as 1080×1920 story cards you can export and share.**

100% local-first, zero-telemetry desktop app (Windows, macOS, Linux) and zero-dependency CLI. Inspired by [Claude Wrapped](https://github.com/potakaaa/claude-wrapped) by **Rald Helbiro (`potakaaa`)**, re-engineered for Antigravity with a Google/Antigravity OKLCH visual system.

[**Live Website & Interactive Demo →**](https://agywrapped.yassinr.me/)

---

## Story Cards Preview

<table>
  <tr>
    <td><img src="site/cards/1.png" alt="Card 01: Your year, wrapped" width="140"/></td>
    <td><img src="site/cards/2.png" alt="Card 02: Prompt cadence & calendar heatmap" width="140"/></td>
    <td><img src="site/cards/3.png" alt="Card 03: Token universe & cache" width="140"/></td>
    <td><img src="site/cards/4.png" alt="Card 04: Peak hour eclipse dial" width="140"/></td>
    <td><img src="site/cards/5.png" alt="Card 05: Top workspaces" width="140"/></td>
    <td><img src="site/cards/6.png" alt="Card 06: Favorite tools & stack" width="140"/></td>
    <td><img src="site/cards/7.png" alt="Card 07: Coding aura & swarms" width="140"/></td>
    <td><img src="site/cards/8.png" alt="Card 08: Year-in-review summary poster" width="140"/></td>
  </tr>
</table>

---

## Features

- **8 Story Cards (`1080×1920`):** Intro, Cadence & 12-Month Heatmap, Token Universe & Cache Breakdown, Peak Hour Quiz & 24-Hour Orbit Dial, Top Workspaces, Lead Tools, Coding Aura & Subagent Swarms, and Switchable Summary Poster.
- **100% Local & Metadata-Only:** Reads only timestamps, token counts, tool names, and folder basenames from `~/.gemini/antigravity`. Prompt text, thinking traces, tool arguments, and source code are never read.
- **Built-in Release Updater:** Desktop menu & setup bar include **Check for Updates…** to verify SHA-256 checksums and install new GitHub releases cleanly.
- **Encrypted One-Time Web QR Phone Transfer:** Share straight to your phone over HTTPS via a Cloudflare Worker + Durable Object (`worker/`); metrics are encrypted locally with AES-256-GCM (the key never leaves the URL `#s=` fragment), and the drop self-destructs on first read or dialog close.
- **Privacy Toggle (`Hide Names` / `--redact`):** Anonymize project folder names into `Project A`, `Project B`, … before exporting `1080×1920` PNG cards.
- **Cross-Platform Desktop App + Offline HTML Export:** Sandboxed Electron app with outbound network blocked, optional ambient soundtrack toggle, and standalone single-file HTML export mode.

---

## Quick Start (CLI / Offline HTML)

Requires Node.js 20+ (Node 22+ enables read-only SQLite workspace & subagent stats):

```bash
# Run directly from GitHub and open your offline Wrapped in the browser
npx -y github:yvs1n/antigravitywrapped --html --open

# Anonymize project names before sharing
npx -y github:yvs1n/antigravitywrapped --html --redact --open

# Terminal summary or JSON
npx -y github:yvs1n/antigravitywrapped --year 2026
npx -y github:yvs1n/antigravitywrapped --json
```

---

## Desktop App & GitHub Releases (Windows, macOS, Linux)

Download prebuilt installers (`.exe`, `.dmg`, `.AppImage`, `.deb`) + `SHA256SUMS.txt` from [GitHub Releases](https://github.com/yvs1n/antigravitywrapped/releases).

> **macOS note:** Unsigned browser downloads carry a macOS quarantine flag. After dragging **Antigravity Wrapped.app** to **Applications**, if macOS Gatekeeper warns before opening, run:
> ```bash
> xattr -cr "/Applications/Antigravity Wrapped.app"
> ```

To cut a new GitHub Release automatically via GitHub Actions ([`.github/workflows/release.yml`](.github/workflows/release.yml)):

```bash
git tag v0.1.5
git push origin v0.1.5
```

You can also run **Release Desktop Installers** manually from the **Actions** tab (`workflow_dispatch` with your tag version).

### Build Locally

```bash
# 1. Build the desktop renderer
node ./desktop/build-renderer.mjs

# 2. Install Electron dev dependencies and run locally
cd desktop
npm install
npm start

# 3. Package installers for your platform
npm run dist:win    # Windows (.exe NSIS + portable)
npm run dist:mac    # macOS (.dmg + .zip)
npm run dist:linux  # Linux (.AppImage + .deb)
```

---

## Public Website & Live Demo

- Live site: `https://agywrapped.yassinr.me/` (also mirrored on GitHub Pages)
- `site/index.html` — Landing page & download guide (`Roboto Flex` + `Google Sans`)
- `site/demo.html` — Interactive story-card demo powered by synthetic sample data (and `#d=` private URL hydration)
- Rebuild `site/demo.html` anytime with: `npm run build:site`

---

## Credits & License

- Created by **Yassin Ragab** ([yassinr.me](https://yassinr.me)) · **MIT License** — see [LICENSE](LICENSE).
- Story-card concept, liquid-silk shader design, and Wrapped UX inspired by [**potakaaa/claude-wrapped**](https://github.com/potakaaa/claude-wrapped) by **Rald Helbiro (`potakaaa`)**, under the MIT License.
- Story slideshow video recap concept and medium-desktop layout contribution by [**s6-r1**](https://github.com/s6-r1).
