/**
 * Returns the complete CSS for the Antigravity Wrapped story deck.
 * Mirrors the minimal poster aesthetic of claude-wrapped (MIT, Rald Helbiro / potakaaa)
 * with Antigravity / Google OKLCH colors and Google Fonts (Roboto Flex & Google Sans).
 *
 * @param {{
 *   allowGoogleFonts?: boolean,
 *   localFonts?: boolean,
 *   fontBaseUrl?: string,
 *   fontDataUris?: { googleSansFlex?: string, robotoFlex?: string, googleSans?: string }
 * }} [options]
 * @returns {string}
 */
export function buildDeckStyles(options = {}) {
  const fdu = options.fontDataUris || null;
  const base = options.fontBaseUrl || (options.localFonts ? './fonts/' : '');
  const gsfSrc = fdu?.googleSansFlex || (base ? `${base}google-sans-flex-latin.woff2` : '');
  const rfSrc = fdu?.robotoFlex || (base ? `${base}roboto-flex-latin.woff2` : '');
  const gsSrc = fdu?.googleSans || (base ? `${base}google-sans-latin.woff2` : '');

  const hasLocalFonts = Boolean(gsfSrc || rfSrc || gsSrc);
  const localFontFaces = hasLocalFonts
    ? `
${gsfSrc ? `@font-face {
  font-family: 'Google Sans Flex Wide';
  font-style: normal;
  font-weight: 100 900;
  font-display: block;
  src: url('${gsfSrc}') format('woff2');
}` : ''}
${rfSrc ? `@font-face {
  font-family: 'Roboto Flex Wide';
  font-style: normal;
  font-weight: 100 900;
  font-display: block;
  src: url('${rfSrc}') format('woff2');
}` : ''}
${gsSrc ? `@font-face {
  font-family: 'Google Sans';
  font-style: normal;
  font-weight: 100 900;
  font-display: block;
  src: url('${gsSrc}') format('woff2');
}` : ''}
`
    : '';

  const fontStack =
    hasLocalFonts
      ? "'Google Sans Flex Wide', 'Roboto Flex Wide', 'Google Sans Flex', 'Google Sans', 'Roboto Flex', system-ui, -apple-system, sans-serif"
      : options.allowGoogleFonts
        ? "'Google Sans Flex', 'Google Sans', 'Roboto Flex', system-ui, -apple-system, sans-serif"
        : "'Google Sans Flex', 'Google Sans', 'Roboto Flex', 'Segoe UI Variable Display', 'SF Pro Display', system-ui, -apple-system, sans-serif";

  return `
${localFontFaces}
:root {
  --page: #080a0f;
  --card: #0e1118;
  --ice: #f5f8fd;
  --ink: #0f121a;
  --azure: #2b7fff;
  --cyan: #7fb0ff;
  --teal: #4fac98;
  --green: #34a853;
  --amber: #fbbc04;
  --coral: #ea4335;
  --rose: #b8679a;
  --violet: #8b6eff;
  --muted: rgba(245, 248, 253, 0.76);
  --line: rgba(245, 248, 253, 0.24);
  --font-ui: ${fontStack};
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color-scheme: dark;
}

@supports (color: oklch(0.5 0.1 255)) {
  :root {
    --page: oklch(0.13 0.015 262);
    --card: oklch(0.16 0.02 262);
    --ice: oklch(0.975 0.008 255);
    --ink: oklch(0.17 0.018 260);
    --azure: oklch(0.62 0.21 258);
    --cyan: oklch(0.76 0.14 235);
    --teal: oklch(0.69 0.11 174);
    --green: oklch(0.67 0.17 148);
    --amber: oklch(0.83 0.17 84);
    --coral: oklch(0.64 0.21 28);
    --rose: oklch(0.62 0.12 340);
    --violet: oklch(0.63 0.18 282);
  }
}

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

[hidden] {
  display: none !important;
}

html, body {
  height: 100dvh;
  overflow: hidden;
  background: var(--page);
  -webkit-tap-highlight-color: transparent;
}

html.phone body {
  background: var(--card);
}

body {
  font-family: var(--font-ui);
  font-stretch: expanded;
  font-variation-settings: 'wdth' 125;
  color: var(--ice);
  -webkit-font-smoothing: antialiased;
}

/* 1080x1920 master poster stage (portrait / mobile) */
#stage {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 1080px;
  height: 1920px;
  transform-origin: 50% 50%;
  overflow: hidden;
  background: var(--card);
  box-shadow: 0 22px 52px rgba(0, 0, 0, 0.54);
}

html:not(.desktop-wide):not(.shot) #stage {
  border-radius: 44px;
  box-shadow: 0 24px 56px rgba(0, 0, 0, 0.56), 0 0 0 2px rgb(255 255 255 / 0.16);
}

.shot #stage {
  box-shadow: none;
}

/* Immersive full-viewport stage on desktop */
html.desktop-wide body {
  background: var(--card);
}

html.desktop-wide #stage {
  position: fixed;
  inset: 0;
  left: 0;
  top: 0;
  width: 100vw;
  height: 100dvh;
  transform: none;
  box-shadow: none;
}

#gl {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.nogl #gl {
  display: none;
}

#deck {
  position: absolute;
  inset: 0;
  z-index: 6;
  pointer-events: none;
}

.card {
  position: absolute;
  inset: 0;
  overflow: hidden;
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.24s ease, visibility 0s 0.24s;
}

.card.on {
  visibility: visible;
  opacity: 1;
  transition: opacity 0.28s cubic-bezier(0.2, 0.8, 0.2, 1) 0.04s;
}

.card:not(.on) * {
  animation-play-state: paused !important;
}

/* 35mm film grain sits above type so typography looks printed into the gradient */
.grain {
  position: absolute;
  inset: 0;
  z-index: 8;
  pointer-events: none;
  background-size: 384px 384px;
}

#bars {
  position: absolute;
  z-index: 7;
  top: 44px;
  left: 84px;
  right: 84px;
  display: flex;
  gap: 8px;
}

#bars i {
  flex: 1;
  height: 3px;
  background: rgba(242, 247, 255, 0.28);
  overflow: hidden;
  transition: background 0.5s;
}

#bars b {
  display: block;
  height: 100%;
  background: var(--ice);
  transform: scaleX(0);
  transform-origin: left;
  transition: background 0.5s;
}

.frame {
  position: absolute;
  z-index: 4;
  top: 78px;
  left: 84px;
  right: 84px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 24px;
  font-weight: 400;
  line-height: 1;
  letter-spacing: 0;
  color: var(--ice);
  transition: color 0.5s;
}

.frame span {
  display: flex;
  align-items: center;
  gap: 14px;
}

.credit {
  position: absolute;
  z-index: 4;
  right: 84px;
  bottom: 96px;
  display: flex;
  align-items: center;
  gap: 18px;
  font-size: 20px;
  font-weight: 300;
  line-height: 1;
  letter-spacing: 0.01em;
  color: rgba(242, 247, 255, 0.7);
}

.credit b {
  font-weight: 400;
  color: var(--ice);
}

.credit.site {
  right: auto;
  left: 84px;
}

.lt .frame { color: var(--ink); }
.lt #bars i { background: rgba(10, 15, 28, 0.24); }
.lt #bars b { background: var(--ink); }

.nav {
  position: absolute;
  z-index: 5;
  top: 0;
  bottom: 0;
  background: none;
  border: 0;
  cursor: pointer;
  -webkit-user-select: none;
  user-select: none;
}

.nav.prev { left: 0; width: 30%; }
.nav.next { right: 0; width: 70%; }

.nav:focus-visible {
  outline: 4px solid var(--cyan);
  outline-offset: -16px;
}

/* Floating bottom dock below 1080x1920 stage */
.bottom-actions {
  position: fixed;
  z-index: 10;
  left: 50%;
  bottom: max(12px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100vw - 24px);
  overflow-x: auto;
  scrollbar-width: none;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgb(14 17 26 / 0.90);
  border: 1px solid rgb(255 255 255 / 0.14);
}

#share, .share-like {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 38px;
  padding: 0 10px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--ice);
  font-family: var(--font-ui);
  font-size: 13px;
  font-weight: 400;
  line-height: 1;
  letter-spacing: 0.01em;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.2s, color 0.2s;
}

#share:hover, .share-like:hover {
  background: rgb(255 255 255 / 0.1);
}

.share-like[aria-pressed="true"] {
  background: rgb(51 135 254 / 0.26);
  color: #fff;
}
#btn-roast[aria-pressed="true"] {
  background: oklch(0.55 0.20 30 / 0.34);
  box-shadow: inset 0 0 0 1px oklch(0.68 0.20 30 / 0.55);
  color: #fff;
}
#btn-web-folder.has-local {
  background: oklch(0.54 0.16 155 / 0.28);
  box-shadow: inset 0 0 0 1px oklch(0.70 0.16 155 / 0.45);
  color: #fff;
}

#share span, .share-like span {
  padding-bottom: 2px;
  border-bottom: 1px solid rgb(244 247 252 / 0.35);
}

.bottom-actions .dock-sep {
  width: 1px;
  height: 18px;
  background: rgb(255 255 255 / 0.16);
}

.dock-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--ice);
  cursor: pointer;
  transition: background-color 0.2s;
}

.dock-icon-btn:hover {
  background: rgb(255 255 255 / 0.12);
}

.desktop-only-toggle {
  display: inline-flex;
}

@media (max-width: 767px), (max-aspect-ratio: 10/11) {
  .desktop-only-toggle {
    display: none !important;
  }
}

@media (max-width: 520px) {
  .bottom-actions {
    gap: 2px;
    padding: 4px 8px;
  }
  .bottom-actions .dock-sep {
    margin: 0 2px;
  }
  #share, .share-like {
    padding: 0 8px;
    font-size: 12.5px;
    gap: 6px;
  }
  .dock-icon-btn {
    width: 30px;
    height: 30px;
  }
}

.shot .bottom-actions, .shot .back-pill, #stage[hidden] ~ .bottom-actions {
  display: none;
}

.back-pill {
  position: fixed;
  z-index: 15;
  top: max(14px, env(safe-area-inset-top));
  left: max(16px, env(safe-area-inset-left));
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 38px;
  padding: 0 14px 0 11px;
  border-radius: 999px;
  background: rgb(14 17 26 / 0.90);
  border: 1px solid rgb(255 255 255 / 0.14);
  color: var(--ice);
  font-family: var(--font-ui);
  font-size: 13px;
  font-weight: 400;
  text-decoration: none;
  transition: background-color 0.2s, border-color 0.2s;
}
.back-pill:hover {
  background: rgb(255 255 255 / 0.12);
  border-color: rgb(255 255 255 / 0.26);
}

:where(button, a):focus-visible {
  outline: 2px solid var(--cyan);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: no-preference) {
  .on .in {
    animation: rise 1s cubic-bezier(0.2, 0.8, 0.2, 1) both;
    animation-delay: calc(var(--d, 0) * 120ms + 250ms);
  }
  .on .dial line {
    animation: draw 0.6s both;
    animation-delay: calc(var(--h) * 40ms + 300ms);
  }
  .on .aura-spin {
    animation: spinSlow 42s linear infinite;
  }
}

@keyframes rise {
  from { opacity: 0; transform: translateY(28px); }
}

@keyframes draw {
  from { opacity: 0; }
}

@keyframes spinSlow {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.fit { display: block; white-space: nowrap; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.rm *, .rm *::before, .rm *::after { animation: none !important; transition: none !important; }

/* Sculptural editorial typography directly on the gradient */
.blk { position: absolute; left: 84px; right: 84px; }
.m { font-size: 26px; font-weight: 400; line-height: 1.55; letter-spacing: -0.005em; color: rgba(242, 247, 255, 0.84); }
.m b { font-weight: 400; color: var(--ice); }
.t { font-weight: 300; letter-spacing: -0.045em; line-height: 0.98; }
.n { display: block; font-weight: 300; letter-spacing: -0.065em; line-height: 0.9; white-space: nowrap; font-variant-numeric: tabular-nums; }
.p { font-weight: 300; font-size: 31px; line-height: 1.52; letter-spacing: -0.015em; color: var(--muted); }
.p b, .p i { font-weight: 400; color: var(--ice); }
.ink, .ink .m { color: var(--ink); }
.ink .p { color: rgba(15, 18, 26, 0.76); }
.ink b, .ink i, .ink .p b, .ink .p i { color: var(--ink); font-weight: 500; }
.arrow { display: flex; align-items: center; gap: 22px; margin-top: 54px; }
.arrow svg { flex: none; }

/* Card 1 portrait defaults */
.c1-main { bottom: 250px; }
.c1-title { font-size: 138px; margin-top: 34px; }
.c1-p { margin-top: 44px; max-width: 780px; }

/* Card 2 prompts */
.c2-main { bottom: 236px; }
.c2-title { font-size: 62px; }
.c2-num { font-size: 250px; margin-top: 34px; }
.c2-p { margin-top: 26px; }
.mchart-wrap { margin-top: 32px; }
.mchart { width: 100%; max-width: 660px; height: 120px; display: block; overflow: visible; }
.mchart line { stroke: rgba(242, 247, 255, 0.34); stroke-width: 14; stroke-linecap: round; }
.mchart line.pk { stroke: var(--amber); }
.mchart text { fill: var(--muted); font-size: 16px; font-weight: 400; text-anchor: middle; }
.mchart text.pk { fill: var(--ice); font-weight: 500; }
.hmap-wrap { margin-top: 32px; }
.hmap { width: 100%; max-width: 890px; height: auto; display: block; overflow: visible; }
.hmap rect.hm-0 { fill: rgb(255 255 255 / 0.08); }
.hmap rect.hm-1 { fill: oklch(0.50 0.12 158 / 0.65); }
.hmap rect.hm-2 { fill: oklch(0.62 0.16 155 / 0.85); }
.hmap rect.hm-3 { fill: oklch(0.72 0.17 150); }
.hmap rect.hm-4 { fill: oklch(0.84 0.15 110); }
.hmap text { fill: var(--muted); font-size: 16px; font-weight: 400; text-anchor: middle; letter-spacing: 0.03em; }
.hmap text.pk { fill: var(--ice); font-weight: 500; }
.rows { margin-top: 40px; }
.rows div { display: flex; justify-content: space-between; align-items: baseline; padding: 17px 0; border-top: 1px solid var(--line); }
.rows b { font-weight: 300; font-size: 40px; letter-spacing: -0.045em; font-variant-numeric: tabular-nums; }

/* Card 3 tokens */
.c3-top { top: 236px; }
.c3-num { font-size: 228px; letter-spacing: -0.04em; }
.c3-unit { font-size: 84px; letter-spacing: -0.03em; }
.c3-sub { font-size: 56px; margin-top: 16px; }
.c3-wp { margin-top: 24px; max-width: 760px; }
.c3-bot { bottom: 236px; }

/* Card 4 dial */
.dial { position: absolute; inset: 0; width: 1080px; height: 1920px; pointer-events: none; }
.dial-wide { display: none; }
.dial line { stroke: rgba(242, 247, 255, 0.85); stroke-width: 2; }
.dial line.pk { stroke: var(--ice); stroke-width: 4; }
.dial circle { fill: none; stroke: rgba(242, 247, 255, 0.5); stroke-width: 1.5; }
.dial text { fill: var(--muted); font-size: 23px; font-weight: 400; text-anchor: middle; dominant-baseline: middle; }
.dial text.pk { fill: var(--ice); font-size: 27px; }
.c4-main { bottom: 236px; }
.c4-num-wrap { font-size: 300px; margin: 14px 0 0 -18px; white-space: nowrap; line-height: 0.9; }
.c4-p { margin-top: 34px; }
.spec { display: grid; grid-template-columns: auto 1fr; gap: 2px 44px; margin-top: 30px; }

/* Card 4 Peak Hour Quiz (hidden automatically in .shot & PNG export) */
.card-4.quiz-locked .dial,
.card-4.quiz-locked .c4-reveal {
  opacity: 0;
  pointer-events: none;
  filter: blur(8px);
}
.card-4 .dial,
.card-4 .c4-reveal {
  transition: opacity 0.52s cubic-bezier(0.2, 0.8, 0.2, 1), filter 0.52s ease;
}
.card-4:not(.quiz-locked) .quiz-wrap {
  opacity: 0;
  pointer-events: none;
  transform: translateY(calc(-50% - 10px));
}
.quiz-wrap {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  z-index: 3;
  pointer-events: auto;
  padding: 28px 30px;
  border-radius: 26px;
  background: rgb(14 17 26 / 0.88);
  border: 1px solid rgb(255 255 255 / 0.16);
  transition: opacity 0.36s ease, transform 0.36s ease;
}
.quiz-title {
  font-size: 38px;
  font-weight: 400;
  line-height: 1.15;
  letter-spacing: -0.03em;
  color: var(--ice);
  margin: 12px 0 22px;
}
.quiz-btns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
.quiz-btn {
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 18px 20px;
  border-radius: 16px;
  border: 1px solid rgb(255 255 255 / 0.16);
  background: rgb(255 255 255 / 0.06);
  color: var(--ice);
  font-family: var(--font-ui);
  font-size: 26px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition: background-color 0.2s, border-color 0.2s, transform 0.15s;
}
.quiz-btn span {
  font-family: var(--font-mono);
  font-size: 15px;
  font-weight: 400;
  color: var(--muted);
}
.quiz-btn:hover {
  background: rgb(255 255 255 / 0.14);
  border-color: rgb(255 255 255 / 0.36);
  transform: translateY(-2px);
}
.quiz-btn.hit {
  border-color: oklch(0.83 0.17 84 / 0.8);
  background: oklch(0.83 0.17 84 / 0.2);
}
.quiz-verdict {
  display: inline-block;
  margin-bottom: 10px;
  padding: 6px 14px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 16px;
  letter-spacing: 0.02em;
  background: rgb(255 255 255 / 0.12);
  border: 1px solid rgb(255 255 255 / 0.18);
  color: var(--ice);
}
.shot .quiz-wrap,
.exporting-png .quiz-wrap,
.shot .theme-bar,
.exporting-png .theme-bar,
.shot .sum-actions,
.exporting-png .sum-actions {
  display: none !important;
}
.exporting-png .card,
.exporting-png .on .in,
.exporting-png .on .dial line {
  transition: none !important;
  animation: none !important;
  opacity: 1 !important;
  transform: none !important;
}
.exporting-png .frame,
.exporting-png #bars i,
.exporting-png #bars b {
  transition: none !important;
}
.exporting-png .card.on {
  opacity: 1 !important;
  visibility: visible !important;
}

/* Card 5 projects */
.c5-top { top: 236px; }
.c5-bot { bottom: 236px; }
.c5-tool { font-size: 112px; margin-top: 16px; }
.c5-p { margin-top: 22px; }
.c5-more { margin-top: 26px; }
.pl { list-style: none; margin-top: 34px; }
.pl li { margin-top: 26px; }
.pl li:first-child { margin-top: 0; padding-bottom: 30px; border-bottom: 1px solid var(--line); }
.pl .t { line-height: 1.14; padding-bottom: 0.04em; }
.pl-0 { font-size: 118px; }
.pl-1 { font-size: 64px; }
.pl-2 { font-size: 58px; }
.pl-3 { font-size: 52px; }
.pl-4 { font-size: 46px; }

/* Card 6 aura emblem centered cleanly on shader scene 5 vortex (540, 626) */
.aura-emblem {
  position: absolute;
  left: 270px;
  top: 356px;
  width: 540px;
  height: 540px;
  color: var(--ice);
}
.c6-main { bottom: 236px; }
.c6-head { display: block; font-size: 80px; }
.c6-tail { font-size: 140px; margin-top: 6px; line-height: 1; }
.c6-p { margin-top: 24px; max-width: 800px; }

/* Card 7 summary */
.c7-top { top: 226px; }
.c7-year { font-size: 390px; letter-spacing: -0.03em; margin: 18px 0 0 -6px; }
.c7-bot { top: 776px; }
.c7-aura { font-size: 84px; }
.c7-sub { margin-top: 18px; font-size: 29px; }
.sum-actions {
  pointer-events: auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 28px;
}
.theme-bar {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border-radius: 999px;
  background: rgb(14 17 24 / 0.56);
  border: 1px solid rgb(255 255 255 / 0.16);
}
.reddit-btn {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 16px 22px;
  border-radius: 999px;
  border: 1px solid oklch(0.72 0.16 32 / 0.45);
  background: oklch(0.28 0.08 32 / 0.72);
  color: var(--ice);
  font-family: var(--font-mono);
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s;
}
.reddit-btn:hover {
  background: oklch(0.36 0.11 32 / 0.85);
  border-color: oklch(0.78 0.18 32 / 0.7);
}
.theme-btn {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s, border-color 0.2s;
}
.theme-btn i {
  width: 12px;
  height: 12px;
  border-radius: 999px;
  display: inline-block;
}
.theme-btn:hover {
  color: var(--ice);
  background: rgb(255 255 255 / 0.08);
}
.theme-btn.on {
  color: var(--ice);
  background: rgb(255 255 255 / 0.14);
  border-color: rgb(255 255 255 / 0.24);
}
.sum-p { font-weight: 300; font-size: 52px; line-height: 1.24; letter-spacing: -0.045em; color: rgba(242, 247, 255, 0.62); margin-top: 44px; padding-top: 40px; border-top: 1px solid var(--line); }
.sum-p b { font-weight: 400; color: var(--ice); }
.cols { display: grid; grid-template-columns: 1.25fr 1fr; gap: 0 60px; margin-top: 44px; padding-top: 30px; border-top: 1px solid var(--line); }
.cols ol { list-style: none; }
.cols li, .cols dd { color: var(--ice); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cols dd { margin-bottom: 10px; }

/* Desktop immersive widescreen layout (progress bar #bars remains identical at top) */
html.desktop-wide #bars {
  top: 22px;
  left: clamp(32px, 5vw, 84px);
  right: clamp(32px, 5vw, 84px);
}

html.desktop-wide .frame {
  top: 44px;
  left: clamp(32px, 5vw, 84px);
  right: clamp(32px, 5vw, 84px);
  font-size: clamp(14px, 1.2vw, 18px);
}

html.desktop-wide .frame svg {
  width: 18px;
  height: 18px;
}

html.desktop-wide .credit.site {
  left: auto;
  right: clamp(32px, 5vw, 84px);
  bottom: max(22px, calc(env(safe-area-inset-bottom) + 10px));
  font-size: 13px;
  gap: 10px;
}

@media (max-width: 1320px) {
  html.desktop-wide .credit.site {
    bottom: 66px;
    right: clamp(24px, 4vw, 48px);
    font-size: 12px;
  }
}

html.desktop-wide .back-pill {
  top: auto;
  bottom: max(14px, env(safe-area-inset-bottom));
  left: clamp(24px, 4vw, 64px);
}

html.desktop-wide .blk {
  left: clamp(36px, 6vw, 96px);
  right: clamp(36px, 6vw, 96px);
}

html.desktop-wide .m {
  font-size: clamp(15px, 1.3vw, 20px);
}

html.desktop-wide .p {
  font-size: clamp(16px, 1.48vw, 23px);
}

html.desktop-wide .rows {
  margin-top: clamp(18px, 2.5dvh, 28px);
}

html.desktop-wide .rows div {
  padding: clamp(10px, 1.3dvh, 15px) 0;
}

html.desktop-wide .rows b {
  font-size: clamp(22px, 2.1vw, 32px);
}

/* Desktop Card 1 */
html.desktop-wide .c1-main {
  bottom: clamp(92px, 12dvh, 136px);
  right: auto;
  max-width: min(940px, 76vw);
}
html.desktop-wide .c1-title {
  font-size: clamp(56px, min(8.2vw, 13.5dvh), 130px);
  margin-top: clamp(14px, 2dvh, 26px);
}
html.desktop-wide .c1-p {
  margin-top: clamp(18px, 2.6dvh, 32px);
  max-width: 680px;
}
html.desktop-wide .arrow {
  margin-top: clamp(20px, 3dvh, 42px);
}

/* Desktop Card 2 */
html.desktop-wide .c2-main {
  top: 50%;
  bottom: auto;
  transform: translateY(-50%);
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.95fr);
  align-items: end;
  gap: clamp(32px, 5vw, 84px);
}
html.desktop-wide .c2-title {
  font-size: clamp(28px, 3.2vw, 48px);
}
html.desktop-wide .c2-num {
  font-size: clamp(84px, min(11.5vw, 21dvh), 180px);
  margin-top: clamp(12px, 2dvh, 24px);
}
html.desktop-wide .c2-p {
  margin-top: clamp(12px, 1.8dvh, 22px);
}
html.desktop-wide .c2-main .rows {
  margin-top: 0;
}
html.desktop-wide .mchart-wrap {
  margin-top: clamp(14px, 2dvh, 24px);
  max-width: 440px;
}
html.desktop-wide .mchart {
  height: 76px;
}
html.desktop-wide .hmap-wrap {
  margin-top: clamp(14px, 2dvh, 24px);
  max-width: 520px;
}
html.desktop-wide .hmap text {
  font-size: 15px;
}
html.desktop-wide .quiz-wrap {
  padding: 20px 22px;
  border-radius: 18px;
}
html.desktop-wide .quiz-title {
  font-size: 22px;
  margin: 8px 0 14px;
}
html.desktop-wide .quiz-btn {
  padding: 11px 14px;
  border-radius: 11px;
  font-size: 15px;
}
html.desktop-wide .quiz-btn span {
  font-size: 11px;
}
html.desktop-wide .quiz-verdict {
  font-size: 12px;
  padding: 4px 10px;
  margin-bottom: 6px;
}
html.desktop-wide .sum-actions {
  margin-top: 0;
  gap: 10px;
}
html.desktop-wide .theme-bar {
  margin-top: 0;
  padding: 5px;
  gap: 4px;
  width: fit-content;
}
html.desktop-wide .reddit-btn {
  padding: 9px 14px;
  font-size: 12px;
  gap: 7px;
}
html.desktop-wide .theme-btn {
  padding: 6px 12px;
  font-size: 12px;
  gap: 6px;
}
html.desktop-wide .theme-btn i {
  width: 9px;
  height: 9px;
}

/* Desktop Card 3 */
html.desktop-wide .c3-top {
  top: clamp(88px, 11.5dvh, 128px);
  right: auto;
  max-width: 58vw;
}
html.desktop-wide .c3-num {
  font-size: clamp(78px, min(10.5vw, 17.5dvh), 158px);
}
html.desktop-wide .c3-unit {
  font-size: clamp(32px, 4vw, 58px);
}
html.desktop-wide .c3-sub {
  font-size: clamp(24px, 2.9vw, 44px);
  margin-top: 6px;
}
html.desktop-wide .c3-wp {
  margin-top: 10px;
  max-width: 540px;
}
html.desktop-wide .c3-bot {
  bottom: clamp(84px, 9.5dvh, 116px);
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  align-items: end;
  gap: clamp(24px, 4vw, 64px);
}
html.desktop-wide .c3-bot .rows {
  margin-top: 0;
}

/* Desktop Card 4 */
html.desktop-wide .dial-portrait { display: none; }
html.desktop-wide .dial-wide {
  display: block;
  inset: auto;
  left: 70vw;
  top: 50dvh;
  width: min(82dvh, 46vw);
  height: min(82dvh, 46vw);
  transform: translate(-50%, -50%);
}
html.desktop-wide .dial-wide text { font-size: 20px; }
html.desktop-wide .dial-wide text.pk { font-size: 24px; }
html.desktop-wide .c4-main {
  right: auto;
  width: min(520px, 42vw);
  top: 50%;
  bottom: auto;
  transform: translateY(-50%);
}
html.desktop-wide .c4-num-wrap {
  font-size: clamp(84px, min(12vw, 20dvh), 184px);
  margin: 10px 0 0 -6px;
}
html.desktop-wide .c4-p {
  margin-top: clamp(14px, 2dvh, 24px);
}
html.desktop-wide .spec {
  gap: 4px 28px;
  margin-top: clamp(16px, 2.2dvh, 26px);
}

/* Desktop Card 5 */
html.desktop-wide .c5-top {
  top: 50%;
  right: auto;
  width: 42vw;
  transform: translateY(-50%);
}
html.desktop-wide .pl {
  margin-top: clamp(14px, 2dvh, 24px);
}
html.desktop-wide .pl li {
  margin-top: clamp(10px, 1.5dvh, 18px);
}
html.desktop-wide .pl li:first-child {
  padding-bottom: clamp(12px, 1.8dvh, 20px);
}
html.desktop-wide .pl-0 { font-size: clamp(36px, min(4.6vw, 8dvh), 72px); }
html.desktop-wide .pl-1 { font-size: clamp(24px, min(2.8vw, 5dvh), 42px); }
html.desktop-wide .pl-2 { font-size: clamp(22px, min(2.5vw, 4.5dvh), 38px); }
html.desktop-wide .pl-3 { font-size: clamp(20px, min(2.2vw, 4dvh), 34px); }
html.desktop-wide .pl-4 { font-size: clamp(18px, min(2vw, 3.6dvh), 30px); }
html.desktop-wide .c5-bot {
  top: 50%;
  bottom: auto;
  left: auto;
  width: 42vw;
  transform: translateY(-50%);
}
html.desktop-wide .c5-tool {
  font-size: clamp(40px, 5vw, 80px);
  margin-top: 10px;
}
html.desktop-wide .c5-p {
  margin-top: 14px;
}
html.desktop-wide .c5-more {
  margin-top: 18px;
  white-space: normal;
}

/* Desktop Card 6 */
html.desktop-wide .aura-emblem {
  left: 70vw;
  top: 50dvh;
  width: min(56dvh, 32vw);
  height: min(56dvh, 32vw);
  margin-left: calc(min(56dvh, 32vw) * -0.5);
  margin-top: calc(min(56dvh, 32vw) * -0.5);
}
html.desktop-wide .c6-main {
  right: auto;
  width: min(620px, 46vw);
  top: 50%;
  bottom: auto;
  transform: translateY(-50%);
}
html.desktop-wide .c6-head { font-size: clamp(28px, 3.5vw, 52px); }
html.desktop-wide .c6-tail { font-size: clamp(50px, min(6.6vw, 11.5dvh), 100px); }
html.desktop-wide .c6-p { margin-top: 14px; }

/* Desktop Card 7 */
html.desktop-wide .c7-top {
  top: clamp(84px, 10.5dvh, 118px);
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 24px;
}
html.desktop-wide .c7-year {
  font-size: clamp(68px, min(10vw, 16dvh), 148px);
  margin: 0;
}
html.desktop-wide .c7-bot {
  top: auto;
  bottom: clamp(86px, 10.5dvh, 118px);
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  grid-template-rows: auto auto;
  gap: clamp(14px, 2.2dvh, 24px) clamp(32px, 5vw, 72px);
  align-items: start;
}
html.desktop-wide .c7-head {
  grid-column: 1 / -1;
}
html.desktop-wide .c7-aura { font-size: clamp(34px, 4vw, 58px); }
html.desktop-wide .c7-sub { font-size: clamp(15px, 1.35vw, 20px); margin-top: 6px; }
html.desktop-wide .sum-p {
  font-size: clamp(21px, min(2.35vw, 3.6dvh), 34px);
  margin-top: 0;
  padding-top: 18px;
}
html.desktop-wide .cols {
  margin-top: 0;
  padding-top: 18px;
  gap: 0 clamp(24px, 3vw, 48px);
}

/* CSS fallback when WebGL2 is missing */
.nogl .card::before { content: ''; position: absolute; inset: 0; background: var(--fb); }
.nogl .card::after { content: ''; position: absolute; inset: 0; background: var(--fs, none); }
.nogl .card > * { z-index: 1; }

/* Native <dialog> for QR phone transfer */
dialog.qr-modal {
  margin: auto;
  max-width: 440px;
  width: calc(100% - 32px);
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--card);
  color: var(--ice);
  padding: 26px;
  font-size: 14px;
  line-height: 1.55;
}
dialog.qr-modal::backdrop { background: rgba(6, 9, 17, 0.84); }
.qr-head { display: flex; justify-content: space-between; align-items: center; }
.qr-head h2 { font-size: 20px; font-weight: 300; letter-spacing: -0.03em; }
.qr-box {
  position: relative;
  margin: 18px auto;
  width: 244px;
  height: 244px;
  padding: 14px;
  border-radius: 18px;
  border: 1px solid rgb(255 255 255 / 0.24);
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 18px 48px rgb(0 0 0 / 0.45);
}
.qr-box svg { width: 100%; height: 100%; display: block; transition: opacity 0.25s, filter 0.25s; }
.qr-box.used svg { opacity: 0.14; filter: blur(3px); }
.qr-used-badge {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 18px;
  font-size: 13px;
  font-weight: 500;
  color: #080a0f;
}
.qr-used-badge b { font-size: 15px; margin-bottom: 4px; }
.qr-meta { color: var(--muted); font-size: 13px; text-align: center; }
.qr-meta b { color: var(--ice); font-weight: 400; }
.qr-url {
  margin-top: 10px;
  padding: 8px 10px;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--cyan);
  word-break: break-all;
  text-align: center;
}
.qr-actions { display: flex; justify-content: center; gap: 10px; align-items: center; margin-top: 14px; }

/* Native <dialog> for holding/saving 1080x1920 PNG screenshot on phone/browser */
dialog.img-modal {
  margin: auto;
  max-width: 400px;
  width: calc(100% - 28px);
  max-height: 92dvh;
  border: 1px solid rgb(255 255 255 / 0.18);
  border-radius: 18px;
  background: var(--card);
  color: var(--ice);
  padding: 18px;
  font-size: 14px;
  overflow: auto;
}
dialog.img-modal::backdrop { background: rgba(6, 9, 17, 0.88); }
.img-preview-frame {
  margin: 14px auto;
  width: min(260px, 66vw);
  aspect-ratio: 9 / 16;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid rgb(255 255 255 / 0.18);
  background: #080a0f;
}
.img-preview-frame img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: contain;
  -webkit-touch-callout: default;
}
.img-save-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 999px;
  background: var(--ice);
  color: var(--ink);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  border: 0;
  cursor: pointer;
}

/* Native <dialog> chooser + 9:16 full story slideshow MP4 recorder/sharer */
dialog.share-modal {
  margin: auto;
  max-width: 416px;
  width: calc(100% - 28px);
  max-height: 92dvh;
  border: 1px solid rgb(255 255 255 / 0.16);
  border-radius: 24px;
  background: oklch(0.16 0.015 255);
  color: var(--ice);
  padding: 14px;
  font-family: var(--font-ui);
  font-size: 14px;
  overflow: auto;
}
dialog.share-modal::backdrop { background: rgb(6 9 17 / 0.86); }
dialog.share-modal .qr-head { padding: 4px 4px 10px; }
.share-choices {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.share-choice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  width: 100%;
  padding: 14px;
  border-radius: 10px;
  border: 1px solid rgb(255 255 255 / 0.14);
  background: oklch(0.20 0.015 255);
  color: var(--ice);
  font-family: var(--font-ui);
  text-align: left;
  cursor: pointer;
  transition: background-color 0.18s, border-color 0.18s, transform 0.14s;
}
.share-choice:hover {
  background: oklch(0.24 0.02 255);
  border-color: rgb(255 255 255 / 0.28);
}
.share-choice:active { transform: scale(0.99); }
.share-choice.primary {
  background: linear-gradient(135deg in oklch, oklch(0.27 0.08 255), oklch(0.22 0.05 220));
  border-color: rgb(127 176 255 / 0.34);
}
.share-choice.primary:hover {
  border-color: rgb(127 176 255 / 0.56);
}
.share-choice-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.share-choice-meta b {
  font-size: 14.5px;
  font-weight: 600;
  color: #fff;
}
.share-choice-meta span {
  font-size: 12.5px;
  line-height: 1.35;
  color: var(--muted);
}
.share-sound-opt {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 2px;
  padding: 4px 6px;
  font-size: 12.5px;
  color: var(--muted);
  cursor: pointer;
  user-select: none;
}
.share-sound-opt input {
  width: 15px;
  height: 15px;
  accent-color: oklch(0.68 0.17 255);
}
.story-video-frame {
  margin: 4px auto 12px;
  width: min(246px, 62vw);
  aspect-ratio: 9 / 16;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid rgb(255 255 255 / 0.16);
  background: #080a0f;
}
.story-video-frame canvas,
.story-video-frame video {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: contain;
}
.story-prog-track {
  width: 100%;
  height: 5px;
  border-radius: 999px;
  background: rgb(255 255 255 / 0.12);
  overflow: hidden;
  margin: 8px 0 6px;
}
.story-prog-fill {
  height: 100%;
  width: 0%;
  border-radius: 999px;
  background-image: linear-gradient(90deg in oklch, oklch(0.66 0.18 255), oklch(0.76 0.14 195));
  transition: width 0.16s linear;
}
.story-status {
  margin: 0;
  text-align: center;
  font-size: 12.5px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.story-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 14px;
}
.story-hint {
  margin: 10px 0 0;
  text-align: center;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--muted);
}

/* Zero-install browser log drop modal */
.web-drop-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 10px;
  padding: 20px 16px;
  border-radius: 12px;
  border: 1.5px dashed rgb(255 255 255 / 0.24);
  background: oklch(0.19 0.02 258 / 0.72);
  transition: border-color 0.18s, background-color 0.18s;
}
.web-drop-zone.drag-over {
  border-color: oklch(0.72 0.18 250);
  background: oklch(0.24 0.05 250 / 0.8);
}
.web-drop-zone p {
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--muted);
  max-width: 34ch;
}
.web-path-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: oklch(0.12 0.015 255);
  border: 1px solid rgb(255 255 255 / 0.12);
}
.web-path-row code {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--cyan);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.web-path-copy {
  flex: none;
  padding: 5px 10px;
  border-radius: 7px;
  border: 1px solid rgb(255 255 255 / 0.16);
  background: rgb(255 255 255 / 0.08);
  color: var(--ice);
  font-family: var(--font-ui);
  font-size: 11.5px;
  cursor: pointer;
}
.web-path-copy:hover { background: rgb(255 255 255 / 0.14); }
.web-year-pills {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  margin-top: 10px;
}
.web-year-pill {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid rgb(255 255 255 / 0.16);
  background: rgb(255 255 255 / 0.06);
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 12px;
  cursor: pointer;
}
.web-year-pill.on {
  background: oklch(0.56 0.18 255 / 0.34);
  border-color: oklch(0.72 0.18 255 / 0.65);
  color: #fff;
}

/* Ambient dark liquid-silk backdrop behind setup, loading, and portrait stage */
#bg-silk {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  display: block;
  pointer-events: none;
}
html.desktop-wide:has(#stage:not([hidden])) #bg-silk {
  opacity: 0;
}

/* Loading & empty setup overlays */
.loading-wrap, .empty-wrap {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgb(8 10 15 / 0.45);
}
.loading-box, .empty-box {
  width: 100%;
  max-width: 500px;
  padding: 36px 32px;
  border-radius: 20px;
  background: rgb(14 17 26 / 0.94);
  border: 1px solid rgb(255 255 255 / 0.12);
  box-shadow: 0 20px 50px rgb(0 0 0 / 0.55);
}
.loading-foot {
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px solid rgb(255 255 255 / 0.1);
  font-size: 12px;
  color: rgb(245 248 253 / 0.56);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.loading-foot b {
  font-weight: 500;
  color: rgb(245 248 253 / 0.82);
}
.btn-update-link {
  border: 0;
  background: transparent;
  padding: 0;
  font-family: var(--font-ui);
  font-size: 12px;
  color: var(--cyan);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.btn-update-link:hover {
  color: var(--ice);
}
.loading-logo {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 22px;
  font-size: 14px;
  letter-spacing: 0.02em;
  color: var(--muted);
}
.loading-logo svg {
  animation: agPulse 2.2s ease-in-out infinite;
}
@keyframes agPulse {
  0%, 100% { transform: scale(1); opacity: 0.95; }
  50% { transform: scale(1.06); opacity: 1; }
}
.loading-box h1, .empty-box h1 { font-size: 32px; font-weight: 400; letter-spacing: -0.03em; line-height: 1.15; }
.loading-box p, .empty-box p { margin-top: 12px; color: var(--muted); font-size: 14.5px; line-height: 1.6; }
.loading-bar {
  margin-top: 24px;
  height: 3px;
  width: 100%;
  border-radius: 999px;
  background: rgb(255 255 255 / 0.1);
  overflow: hidden;
  position: relative;
}
.loading-bar::after {
  content: '';
  position: absolute;
  inset: 0;
  width: 45%;
  border-radius: 999px;
  background: linear-gradient(90deg in oklch, #3387fe, #4fac98, #8bce5a, #f7ad2a, #ec5848, #b8679a, #797ccd, #3387fe);
  animation: agSlide 1.35s ease-in-out infinite;
}
@keyframes agSlide {
  0% { transform: translateX(-110%); }
  100% { transform: translateX(240%); }
}
.setup-check {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-top: 18px;
  font-size: 13.5px;
  color: var(--ice);
  cursor: pointer;
  user-select: none;
}
.setup-check input {
  width: 16px;
  height: 16px;
  accent-color: #3387fe;
  cursor: pointer;
}
.setup-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 22px;
}
.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 18px;
  border: 0;
  border-radius: 999px;
  background: #3387fe;
  color: #fff;
  font-family: var(--font-ui);
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
}
.btn-primary:hover { background: #4a96ff; }
.btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 16px;
  border-radius: 999px;
  background: rgb(255 255 255 / 0.08);
  border: 1px solid rgb(255 255 255 / 0.14);
  color: var(--ice);
  font-family: var(--font-ui);
  font-size: 13.5px;
  cursor: pointer;
}
.btn-secondary:hover { background: rgb(255 255 255 / 0.14); }
.toast {
  position: fixed;
  z-index: 30;
  top: 20px;
  left: 50%;
  transform: translate(-50%, -8px);
  padding: 9px 16px;
  border-radius: 999px;
  background: rgb(14 17 24 / 0.94);
  border: 1px solid rgb(255 255 255 / 0.16);
  color: var(--ice);
  font-size: 13px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s, transform 0.2s;
}
.toast.show {
  opacity: 1;
  transform: translate(-50%, 0);
}

@media (forced-colors: active) {
  #stage, dialog.qr-modal, .loading-box, .empty-box { border: 1px solid CanvasText; }
  #share, .share-like, .btn-primary, .btn-secondary { color: ButtonText; }
}
`;
}
