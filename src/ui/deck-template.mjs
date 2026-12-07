import fs from 'node:fs';
import { buildBrowserScannerScript } from './browser-scanner.mjs';
import { buildCanvasExportScript } from './canvas-renderer.mjs';
import { buildDeckStyles } from './styles.mjs';

let cachedMp4MuxerScript = null;
function getMp4MuxerScript() {
  if (cachedMp4MuxerScript !== null) return cachedMp4MuxerScript;
  try {
    const raw = fs.readFileSync(new URL('../../node_modules/mp4-muxer/build/mp4-muxer.js', import.meta.url), 'utf8');
    cachedMp4MuxerScript = raw.replace(/<\/script/gi, '<\\/script');
  } catch {
    cachedMp4MuxerScript = '';
  }
  return cachedMp4MuxerScript;
}

/**
 * Safely serializes JSON for embedding inside an inline HTML <script> block.
 * @param {unknown} value
 * @returns {string}
 */
export function safeJsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Generates the complete self-contained HTML for the Antigravity Wrapped 7-card story deck.
 * Mirrors the WebGL2 shader, 35mm grain, hairline typography, and glyph-by-glyph PNG Share
 * architecture of claude-wrapped (MIT, Rald Helbiro / potakaaa) in Antigravity / Google colors,
 * plus URL-fragment `#d=` hydration for zero-server mobile sharing and Desktop QR transfer.
 *
 * @param {object | null} initialStats
 * @param {{
 *   mode?: 'standalone' | 'desktop' | 'demo',
 *   allowGoogleFonts?: boolean,
 *   localFonts?: boolean,
 *   fontBaseUrl?: string,
 *   fontDataUris?: { googleSansFlex?: string, robotoFlex?: string, googleSans?: string },
 *   title?: string
 * }} [options]
 * @returns {string}
 */
export function renderWrappedHtml(initialStats, options = {}) {
  const mode = options.mode ?? 'standalone';
  const allowGoogleFonts = Boolean(options.allowGoogleFonts);
  const localFonts = Boolean(options.localFonts);
  const fontBaseUrl = options.fontBaseUrl || '';
  const fontDataUris = options.fontDataUris || null;
  const title = options.title ?? 'Antigravity Wrapped';

  let csp = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data: blob:; media-src blob:;";
  if (allowGoogleFonts) {
    csp = "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'unsafe-inline'; img-src 'self' data: blob:; media-src blob:; connect-src 'self' https://agywrapped.yassinr.me;";
  } else if (localFonts || fontDataUris || fontBaseUrl) {
    csp = "default-src 'none'; style-src 'unsafe-inline'; font-src 'self' data:; script-src 'unsafe-inline'; img-src 'self' data: blob:; media-src blob:;";
  }

  const googleFontsLinks = allowGoogleFonts
    ? `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wdth,wght@8..144,75..135,200..800&family=Google+Sans:wght@400;500;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">`
    : '';

  const embeddedData = initialStats ? safeJsonForScript(initialStats) : 'null';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>${title}</title>
${allowGoogleFonts ? `<meta name="description" content="Interactive 9:16 Antigravity Wrapped 2026 demo — tap through eight WebGL2 story cards or hydrate locally from a private #d= link.">
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://agywrapped.yassinr.me/demo.html">
<link rel="icon" href="./favicon.svg" type="image/svg+xml">` : ''}
${googleFontsLinks}
<style>${buildDeckStyles({ allowGoogleFonts, localFonts, fontBaseUrl, fontDataUris })}</style>
</head>
<body>
<canvas id="bg-silk" aria-hidden="true"></canvas>
<audio id="ambient-audio" loop playsinline preload="auto" hidden></audio>
<main id="stage" aria-label="Antigravity Wrapped story" ${mode === 'desktop' ? 'hidden' : ''}>
  <canvas id="gl" aria-hidden="true"></canvas>
  <div id="deck"></div>
  <div class="grain" aria-hidden="true"></div>
  <div id="bars" aria-hidden="true"></div>
  <div class="frame" aria-hidden="true"><span id="mark"></span><span id="folio"></span></div>
  <p class="credit site" id="site"><b>agywrapped.yassinr.me</b></p>
  <button class="nav prev" type="button" aria-label="Previous card"></button>
  <button class="nav next" type="button" aria-label="Next card"></button>
</main>

${mode === 'demo' ? '<a class="back-pill" href="./index.html" aria-label="Back to main page"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg><span>Back</span></a>' : ''}

<div class="loading-wrap" id="loading-wrap" role="status" aria-live="polite" ${mode === 'desktop' ? '' : 'hidden'}>
  <div class="loading-box">
    <div class="loading-logo">
      <svg width="24" height="24" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d="M50 7C61 7 68 25 76 54C81 71 88 83 94 89C97 92 93 96 89 93C74 82 66 64 50 64C34 64 26 82 11 93C7 96 3 92 6 89C12 83 19 71 24 54C32 25 39 7 50 7Z"/></svg>
      <span>Antigravity Wrapped</span>
    </div>
    <h1 id="loading-title">Scanning your Antigravity year…</h1>
    <p id="loading-desc">Reading timestamps, token counts, and workspace basenames from <code>~/.gemini/antigravity</code>. Prompts and code stay untouched.</p>
    <div class="loading-bar" aria-hidden="true"></div>
    <label class="setup-check" ${mode === 'desktop' ? '' : 'hidden'}><input type="checkbox" id="chk-loading-redact"><span>Anonymize project names (<code>Project A</code>, <code>Project B</code>…) before scanning &amp; exporting</span></label>
    <div class="setup-actions" ${mode === 'desktop' ? '' : 'hidden'}>
      <button id="btn-loading-folder" class="btn-secondary" type="button">Choose folder…</button>
      <button id="btn-loading-demo" class="btn-secondary" type="button">Preview sample</button>
    </div>
    <div class="loading-foot"><span>by <b>yassinr.me</b> · inspired by <b>potakaaa</b> (MIT)</span>${mode === 'desktop' ? '<button type="button" class="btn-update-link" data-check-update>Check for updates</button>' : ''}</div>
  </div>
</div>

<div class="empty-wrap" id="empty-wrap" hidden>
  <div class="empty-box">
    <div class="loading-logo">
      <svg width="24" height="24" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d="M50 7C61 7 68 25 76 54C81 71 88 83 94 89C97 92 93 96 89 93C74 82 66 64 50 64C34 64 26 82 11 93C7 96 3 92 6 89C12 83 19 71 24 54C32 25 39 7 50 7Z"/></svg>
      <span>${mode === 'desktop' ? 'Setup' : 'One-Time Link'}</span>
    </div>
    <h1 id="empty-title">No Antigravity activity found</h1>
    <p id="empty-desc">Checked <code>~/.gemini/antigravity</code> for local session history. Pick your Antigravity data folder or preview with sample metrics.</p>
    <label class="setup-check" ${mode === 'desktop' ? '' : 'hidden'}><input type="checkbox" id="chk-empty-redact"><span>Anonymize project names (<code>Project A</code>, <code>Project B</code>…)</span></label>
    ${mode === 'desktop' ? `<div class="setup-actions">
      <button id="btn-empty-folder" class="btn-primary" type="button">Choose Antigravity folder</button>
      <button id="btn-empty-demo" class="btn-secondary" type="button">Preview with sample data</button>
    </div>` : `<div class="setup-actions">
      <button id="btn-empty-demo" class="btn-primary" type="button">Preview sample deck</button>
    </div>`}
    <div class="loading-foot"><span>by <b>yassinr.me</b> · inspired by <b>potakaaa</b> (MIT)</span>${mode === 'desktop' ? '<button type="button" class="btn-update-link" data-check-update>Check for updates</button>' : ''}</div>
  </div>
</div>

<div class="toast" id="toast" role="status" aria-live="polite"></div>

<div class="bottom-actions">
  <button id="btn-prev" class="dock-icon-btn" type="button" title="Previous card (Left arrow)" aria-label="Previous card"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3L5 8l5 5"/></svg></button>
  <button id="btn-pause" class="dock-icon-btn" type="button" title="Pause / Resume auto-advance (Space)" aria-label="Pause or resume" aria-pressed="false"><svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="3.5" y="3" width="3" height="10" rx="0.8"/><rect x="9.5" y="3" width="3" height="10" rx="0.8"/></svg></button>
  <button id="btn-next" class="dock-icon-btn" type="button" title="Next card (Right arrow)" aria-label="Next card"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3l5 5-5 5"/></svg></button>
  <span class="dock-sep" aria-hidden="true"></span>
  <button id="btn-sound" class="dock-icon-btn" type="button" title="Toggle ambient soundtrack (A)" aria-label="Toggle ambient soundtrack" aria-pressed="false"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3.2L4.6 6H2.2v4h2.4L8 12.8V3.2z"/><path d="M11.2 5.6l3.2 4.8M14.4 5.6l-3.2 4.8"/></svg></button>
  <button id="btn-roast" class="share-like" type="button" title="Toggle brutal Roast Mode (R)" aria-pressed="false"><span>Roast</span></button>
  ${mode === 'demo' ? '<button id="btn-web-folder" class="share-like" type="button" title="Load your own ~/.gemini/antigravity logs locally in browser"><span>Your logs</span></button>' : ''}
  <button id="btn-redact" class="share-like" type="button" title="Hide real project folder names (Ctrl/Cmd + H)" aria-pressed="false"><span>Hide names</span></button>
  <button id="btn-view" class="share-like desktop-only-toggle" type="button" title="Toggle 9:16 mobile story view (M)" aria-pressed="false"><span>Mobile view</span></button>
  ${mode === 'desktop' ? `<button id="btn-folder" class="share-like" type="button" title="Choose a different Antigravity data folder"><span>Folder</span></button>
  <button id="btn-phone" class="share-like" type="button" title="Send story cards to your phone via private QR code"><span>Send to phone</span></button>` : ''}
  <span class="dock-sep" aria-hidden="true"></span>
  <button id="share" type="button" title="Save or share card PNG or full 9:16 story slideshow"><span>Share</span><svg width="22" height="12" viewBox="0 0 26 12" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M0 6h25M20 1l5 5-5 5"/></svg></button>
</div>

<dialog id="share-dialog" class="share-modal" aria-labelledby="share-dialog-title">
  <div class="qr-head">
    <h2 id="share-dialog-title">Share Wrapped</h2>
    <button id="btn-share-close" class="share-like" type="button"><span>Close</span></button>
  </div>
  <div id="share-chooser" class="share-choices">
    <button id="btn-share-slideshow" class="share-choice primary" type="button">
      <div class="share-choice-meta">
        <b>Full story slideshow (MP4)</b>
        <span id="share-story-sub">All 8 slides · 20s 9:16 video to post to your story</span>
      </div>
      <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><polygon points="4.5,2.8 13,8 4.5,13.2"/></svg>
    </button>
    <button id="btn-share-card" class="share-choice" type="button">
      <div class="share-choice-meta">
        <b>This card only (PNG)</b>
        <span id="share-card-sub">Save or share this slide as 1080 × 1920 image</span>
      </div>
      <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M2.5 13h11"/></svg>
    </button>
    <button id="btn-share-reddit" class="share-choice" type="button">
      <div class="share-choice-meta">
        <b>Copy summary for Reddit</b>
        <span>Formatted Markdown stats &amp; roast ready for comment threads</span>
      </div>
      <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="8" height="9" rx="1.5"/><path d="M3.5 11.5V3.5A1.5 1.5 0 0 1 5 2h6"/></svg>
    </button>
    <label class="share-sound-opt"><input type="checkbox" id="chk-story-sound" checked><span>Include ambient soundtrack in story video</span></label>
  </div>
  <div id="story-export-view" hidden>
    <div class="story-video-frame">
      <canvas id="story-preview-canvas" width="540" height="960"></canvas>
      <video id="story-video-el" controls playsinline loop hidden></video>
    </div>
    <div class="story-prog-track"><div class="story-prog-fill" id="story-prog-fill"></div></div>
    <p class="story-status" id="story-status">Preparing story slides…</p>
    <div class="story-actions" id="story-actions-live">
      <button id="btn-story-cancel" class="share-like" type="button"><span>Cancel</span></button>
    </div>
    <div class="story-actions" id="story-actions-done" hidden>
      ${mode !== 'desktop' ? '<button id="btn-story-native-share" class="img-save-link" type="button" hidden>Share to Story</button>' : ''}
      ${mode === 'desktop'
        ? '<button id="btn-story-save" class="img-save-link" type="button">Save Story Video</button>'
        : '<a id="btn-story-dl" class="img-save-link" download="antigravity-wrapped-story.mp4" href="#">Download Video</a>'}
      <button id="btn-story-remake" class="share-like" type="button"><span>Render again</span></button>
    </div>
    ${mode === 'desktop'
      ? '<p class="story-hint">Want to post straight to Instagram or TikTok? Use <b>Send to phone</b> in the dock to export on mobile.</p>'
      : '<p class="story-hint" id="story-mobile-hint">Tap <b>Share to Story</b> to send to Instagram Stories, TikTok, or Save Video.</p>'}
  </div>
</dialog>

${mode === 'desktop' ? `
<dialog id="qr-dialog" class="qr-modal" aria-labelledby="qr-title">
  <div class="qr-head">
    <h2 id="qr-title">Send to your phone</h2>
    <button id="btn-qr-close" class="share-like" type="button"><span>Close</span></button>
  </div>
  <div class="qr-box" id="qr-box" aria-label="Encrypted one-time web QR code">
    <div id="qr-svg-wrap" style="width:100%;height:100%"></div>
    <div class="qr-used-badge" id="qr-used-badge" hidden><b>Opened on device</b><span>This one-time web link is now wiped</span></div>
  </div>
  <p class="qr-meta" id="qr-countdown">Encrypted one-time web QR · expires in <b>10:00</b></p>
  <div class="qr-url" id="qr-url"></div>
  <div class="qr-actions">
    <button id="btn-qr-refresh" class="share-like" type="button"><span>Generate new QR</span></button>
  </div>
</dialog>
` : `
<dialog id="img-dialog" class="img-modal" aria-labelledby="img-save-title">
  <div class="qr-head">
    <h2 id="img-save-title">Card screenshot</h2>
    <button id="btn-img-close" class="share-like" type="button"><span>Close</span></button>
  </div>
  <div class="img-preview-frame"><img id="img-save-el" alt="Antigravity Wrapped 1080x1920 PNG screenshot"></div>
  <p class="qr-meta">Press &amp; hold the image above to <b>Save to Photos</b></p>
  <div class="qr-actions">
    <a id="img-save-dl" class="img-save-link" download="antigravity-wrapped.png" href="#">Download PNG</a>
  </div>
</dialog>
`}

${mode === 'demo' ? `
<dialog id="web-import-dialog" class="share-modal" aria-labelledby="web-import-title">
  <div class="qr-head">
    <h2 id="web-import-title">Load your logs locally</h2>
    <button id="btn-web-import-close" class="share-like" type="button"><span>Close</span></button>
  </div>
  <div class="web-drop-zone" id="web-drop-zone">
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v6m0-6-2.5 2.5M12 11l2.5 2.5"/></svg>
    <b>Drop your <code>antigravity</code> folder here</b>
    <p>Reads only <code>transcript.jsonl</code> timestamps, token counts &amp; tool names in your browser tab — <b>0 bytes leave your device</b>.</p>
    <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:4px">
      <button id="btn-web-pick" class="img-save-link" type="button">Choose ~/.gemini/antigravity</button>
    </div>
    <input id="web-dir-input" type="file" webkitdirectory directory multiple hidden>
  </div>
  <div class="web-path-row">
    <code id="web-path-code">~/.gemini/antigravity</code>
    <button id="btn-web-copy-path" class="web-path-copy" type="button">Copy path</button>
  </div>
  <p class="story-hint" id="web-import-hint">Tip: paste the path into the picker (on macOS press <code>Cmd+Shift+.</code> to show <code>.gemini</code>).</p>
  <p class="story-status" id="web-import-status" style="margin-top:10px" hidden></p>
  <div class="web-year-pills" id="web-year-pills" hidden></div>
</dialog>
` : ''}

<script>${getMp4MuxerScript()}</script>
<script>
const APP_MODE = ${JSON.stringify(mode)};
let DATA = ${embeddedData};
const html = document.documentElement;
const SHOT = /[?&]shot/.test(location.search);
const RM = SHOT || matchMedia('(prefers-reduced-motion: reduce)').matches;
html.classList.toggle('rm', RM);
html.classList.toggle('shot', SHOT);

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf = n => Math.round(Number(n || 0)).toLocaleString('en-US');
const UNITS = [[1e12,'T','trillion'],[1e9,'B','billion'],[1e6,'M','million'],[1e3,'K','thousand']];
const unit = n => UNITS.find(u => n >= u[0]) || [1,'',''];
const bigN = n => { const v = unit(n)[0], x = n / v; if (v === 1) return Math.round(n); const p = x >= 100 ? 1 : 10; return Math.floor(x * p) / p; };
const bigU = (n, long) => unit(n)[long ? 2 : 1];
const big = n => (unit(n)[0] === 1 ? nf(n) : bigN(n)) + bigU(n);
const dec1 = n => Number(n || 0).toFixed(1);
const rawInt = n => String(Math.round(Number(n || 0)));
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const hr = h => ((h % 12) || 12) + (h < 12 ? ' AM' : ' PM');
const hrNum = h => hr(((Math.round(h) % 24) + 24) % 24).split(' ')[0];
const usd = n => '~$' + nf(n);
const F = { nf, big, bigN: n => String(bigN(n)), dec1, hrNum, rawInt, usd };
const N = (v, f = 'nf') => '<span class="cnt" data-v="' + (+v) + '" data-f="' + f + '">' + F[f](v) + '</span>';
function formatCounterAt(v, f, p) {
  if (p >= 1) return F[f](v);
  if (f === 'dec1') return (v * p).toFixed(1);
  if (f === 'hrNum') return hrNum(Math.round(v * p));
  if (f === 'rawInt') return String(Math.round(v * p));
  if (f === 'usd') return '~$' + nf(v * p);
  if (f.startsWith('big') && unit(v)[0] > 1) {
    const end = bigN(v), dp = end % 1 ? 1 : 0, suf = f === 'big' ? bigU(v) : '';
    return (end * p).toFixed(dp) + suf;
  }
  return nf(v * p);
}
const dayFmt = s => s ? new Date(String(s).slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';
const pl = (n, one, many) => +n === 1 ? one : (many || one + 's');
const pad = n => String(n).padStart(2, '0');
const spark = (s = 22) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 100 100" fill="currentColor" stroke="none" aria-hidden="true"><path d="M50 7C61 7 68 25 76 54C81 71 88 83 94 89C97 92 93 96 89 93C74 82 66 64 50 64C34 64 26 82 11 93C7 96 3 92 6 89C12 83 19 71 24 54C32 25 39 7 50 7Z"/></svg>';
const arrow = (w = 250) => '<svg width="' + w + '" height="14" viewBox="0 0 ' + w + ' 14" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M0 7h' + (w - 1) + 'M' + (w - 7) + ' 1l6 6-6 6"/></svg>';

let redactNames = Boolean(DATA && DATA.redactedProjects);
let roastMode = false;
const _themeParam = new URLSearchParams(location.search).get('theme');
let summaryTheme = _themeParam !== null ? Math.max(0, Math.min(3, parseInt(_themeParam, 10) || 0)) : 0;
let quizRevealed = false;
let quizVerdictText = '';
function projLabel(name, idx) {
  if (!redactNames) return name;
  let n = idx, out = '';
  while (n >= 0) { out = String.fromCharCode(65 + (n % 26)) + out; n = Math.floor(n / 26) - 1; }
  return 'Project ' + out;
}

function buildAuraEmblem(auraId) {
  const rings = '<circle cx="270" cy="270" r="210" stroke="rgba(94,194,255,0.45)" stroke-width="1.6"/>'
    + '<circle cx="270" cy="270" r="146" stroke="rgba(247,173,42,0.58)" stroke-width="1.6" stroke-dasharray="8 10"/>'
    + '<circle cx="270" cy="270" r="82" stroke="rgba(245,248,253,0.78)" stroke-width="1.8"/>';
  let core;
  if (auraId === 'swarm-conductor') {
    core = '<circle cx="270" cy="60" r="12" fill="#f7ad2a"/>'
      + '<circle cx="480" cy="270" r="11" fill="#ec5848"/>'
      + '<circle cx="270" cy="480" r="11" fill="#3387fe"/>'
      + '<circle cx="60" cy="270" r="11" fill="#8bce5a"/>'
      + '<circle cx="373" cy="167" r="8" fill="#b8679a"/>'
      + '<circle cx="167" cy="373" r="8" fill="#4fac98"/>';
  } else if (auraId === 'midnight-compiler') {
    core = '<circle cx="298" cy="242" r="78" fill="#121317" stroke="#f7ad2a" stroke-width="2.5"/>'
      + '<circle cx="270" cy="60" r="10" fill="#f7ad2a"/>'
      + '<circle cx="416" cy="270" r="9" fill="#ec5848"/>'
      + '<circle cx="124" cy="270" r="9" fill="#3387fe"/>'
      + '<circle cx="270" cy="416" r="9" fill="#797ccd"/>';
  } else if (auraId === 'context-whisperer') {
    core = '<circle cx="270" cy="270" r="112" stroke="#4fac98" stroke-width="1.6"/>'
      + '<circle cx="270" cy="270" r="46" stroke="#ec5848" stroke-width="2"/>'
      + '<circle cx="270" cy="270" r="14" fill="#f7ad2a"/>'
      + '<circle cx="270" cy="124" r="9" fill="#8bce5a"/>'
      + '<circle cx="270" cy="416" r="9" fill="#3387fe"/>';
  } else if (auraId === 'terminal-tactician') {
    core = '<path d="M210 225L278 270L210 315" stroke="#f7ad2a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<line x1="286" y1="315" x2="346" y2="315" stroke="#4fac98" stroke-width="5" stroke-linecap="round"/>'
      + '<circle cx="270" cy="60" r="10" fill="#8bce5a"/>'
      + '<circle cx="480" cy="270" r="10" fill="#ec5848"/>'
      + '<circle cx="270" cy="480" r="10" fill="#3387fe"/>';
  } else {
    core = '<path d="M270 144L296 244L396 270L296 296L270 396L244 296L144 270L244 244Z" stroke="#f7ad2a" stroke-width="2.4" fill="rgba(51,135,254,0.18)"/>'
      + '<circle cx="270" cy="144" r="9" fill="#f7ad2a"/>'
      + '<circle cx="396" cy="270" r="9" fill="#ec5848"/>'
      + '<circle cx="270" cy="396" r="9" fill="#3387fe"/>'
      + '<circle cx="144" cy="270" r="9" fill="#8bce5a"/>';
  }
  return '<svg class="aura-emblem aura-spin" viewBox="0 0 540 540" fill="none" aria-hidden="true">' + rings + core + '</svg>';
}

function b64uToBytes(str) {
  const b64 = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (b64.length % 4)) % 4;
  const bin = atob(b64 + '='.repeat(padLen));
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}

function normalizeParsedStats(parsed) {
  if (!parsed || !parsed.totals || !parsed.activity || !parsed.aura) return null;
  if (Array.isArray(parsed.activity.dailyHeatmap)) {
    parsed.activity.dailyHeatmap = parsed.activity.dailyHeatmap.map(d => Array.isArray(d) ? { date: d[0], prompts: d[1] } : d);
  }
  return { ...parsed, sourceStatus: { dataFound: true } };
}

// Hydrate stats from encrypted Cloudflare one-time drop (#s=<id>.<key>) or static fragment (#d=...)
async function decodeHashPayload() {
  const sMatch = location.hash.match(/s=([a-f0-9]{32})\.([A-Za-z0-9_-]+)/);
  if (sMatch) {
    const dropId = sMatch[1];
    const keyB64 = sMatch[2];
    history.replaceState(null, '', location.pathname + location.search + '#1');
    if (loadingWrap) {
      const lt = document.getElementById('loading-title');
      const ld = document.getElementById('loading-desc');
      if (lt) lt.textContent = 'Decrypting your Antigravity Wrapped…';
      if (ld) ld.textContent = 'Pulling encrypted one-time drop from agywrapped.yassinr.me. Only your device holds the key.';
      loadingWrap.hidden = false;
      stage.hidden = true;
    }
    try {
      const origin = (location.hostname === 'agywrapped.yassinr.me' || location.hostname === 'antigravitywrapped.pages.dev')
        ? ''
        : 'https://agywrapped.yassinr.me';
      const resp = await fetch(origin + '/api/drop/' + encodeURIComponent(dropId), { cache: 'no-store' });
      if (!resp.ok) {
        return { expiredDrop: true };
      }
      const payload = await resp.json();
      const rawKey = b64uToBytes(keyB64);
      const ivBytes = b64uToBytes(payload.iv);
      const cipherBytes = b64uToBytes(payload.ciphertext);
      const cryptoKey = await crypto.subtle.importKey('raw', rawKey, { name: 'AES-GCM' }, false, ['decrypt']);
      const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivBytes }, cryptoKey, cipherBytes);
      const ds = new DecompressionStream('deflate-raw');
      const stream = new Blob([plainBuf]).stream().pipeThrough(ds);
      const text = await new Response(stream).text();
      return normalizeParsedStats(JSON.parse(text)) || { expiredDrop: true };
    } catch {
      return { expiredDrop: true };
    } finally {
      if (loadingWrap) loadingWrap.hidden = true;
    }
  }

  const m = location.hash.match(/d=([A-Za-z0-9_-]+)/);
  if (!m || typeof DecompressionStream === 'undefined') return null;
  try {
    const bytes = b64uToBytes(m[1]);
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    const text = await new Response(stream).text();
    return normalizeParsedStats(JSON.parse(text));
  } catch {
    return null;
  }
}

const DIAL = { x: 650, y: 660, r: 300 };
const DIAL_WIDE = { x: 500, y: 500, r: 220 };

function renderDialSvg(act, ph, hMax, wide) {
  const d = wide ? DIAL_WIDE : DIAL;
  const rBase = wide ? d.r : d.r + 34;
  const maxBar = wide ? 165 : 200;
  const lblR = wide ? d.r - 36 : d.r - 6;
  const pkPad = wide ? 26 : 34;
  const cls = wide ? 'dial dial-wide' : 'dial dial-portrait';
  const vb = wide ? '0 0 1000 1000' : '0 0 1080 1920';
  return '<svg class="' + cls + '" viewBox="' + vb + '" role="img" aria-label="Prompts by hour of day, peak at ' + esc(hr(ph)) + '">'
    + '<circle cx="' + d.x + '" cy="' + d.y + '" r="' + rBase + '"/>'
    + act.hourlyPrompts.map((v, h) => {
        const a = h / 24 * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), r0 = rBase, r1 = r0 + 10 + maxBar * v / hMax;
        return '<line class="' + (h === ph ? 'pk' : '') + '" style="--h:' + h + '" x1="' + (d.x + c * r0).toFixed(1) + '" y1="' + (d.y + s * r0).toFixed(1) + '" x2="' + (d.x + c * r1).toFixed(1) + '" y2="' + (d.y + s * r1).toFixed(1) + '"/>'
          + (h === ph ? '<text class="pk" x="' + (d.x + c * (r1 + pkPad)).toFixed(1) + '" y="' + (d.y + s * (r1 + pkPad)).toFixed(1) + '" style="text-anchor:' + (c < -.3 ? 'end' : c > .3 ? 'start' : 'middle') + '">' + esc(hr(ph)) + '</text>' : '');
      }).join('')
    + [[0, '00'], [6, '06'], [12, '12'], [18, '18']].map(([h, l]) => {
        const a = h / 24 * Math.PI * 2 - Math.PI / 2;
        return '<text x="' + (d.x + Math.cos(a) * lblR).toFixed(1) + '" y="' + (d.y + Math.sin(a) * lblR).toFixed(1) + '">' + l + '</text>';
      }).join('')
    + '</svg>';
}

function renderHeatmapSvg(yearVal, heatmap, peakMonth) {
  const rows = Array.isArray(heatmap) ? heatmap : [];
  const counts = {};
  let maxYear = Number(yearVal);
  for (const d of rows) {
    if (!d || !d.date) continue;
    const key = String(d.date).slice(0, 10);
    counts[key] = (counts[key] || 0) + Number(d.prompts || 0);
    if (!Number.isFinite(maxYear)) {
      const y = parseInt(key.slice(0, 4), 10);
      if (y > (maxYear || 0)) maxYear = y;
    }
  }
  const yr = Number.isFinite(maxYear) && maxYear > 2000 ? maxYear : 2026;
  const nonZero = Object.values(counts).filter(v => v > 0).sort((a, b) => a - b);
  if (!nonZero.length) return '';
  const q1 = nonZero[Math.floor(nonZero.length * 0.25)] || 1;
  const q2 = nonZero[Math.floor(nonZero.length * 0.50)] || q1 + 1;
  const q3 = nonZero[Math.floor(nonZero.length * 0.80)] || q2 + 1;
  const pitch = 16.5, size = 12.2, padX = 11, padY = 4;
  const jan1 = new Date(yr, 0, 1);
  const jan1Dow = jan1.getDay();
  let rects = '';
  for (let doy = 0; doy < 366; doy++) {
    const dt = new Date(yr, 0, 1 + doy);
    if (dt.getFullYear() !== yr) break;
    const col = Math.floor((doy + jan1Dow) / 7);
    if (col >= 52) break;
    const row = dt.getDay();
    const iso = yr + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
    const v = counts[iso] || 0;
    const lvl = !v ? 0 : v >= q3 ? 4 : v >= q2 ? 3 : v >= q1 ? 2 : 1;
    rects += '<rect class="hm-' + lvl + '" x="' + (padX + col * pitch).toFixed(1) + '" y="' + (padY + row * pitch).toFixed(1) + '" width="' + size + '" height="' + size + '" rx="2.8"/>';
  }
  const mLabels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((mn, mIdx) => {
    const mid = new Date(yr, mIdx, 15);
    const doy = Math.floor((mid - jan1) / 86400000);
    const col = Math.min(51, Math.floor((doy + jan1Dow) / 7));
    const x = (padX + col * pitch + size / 2).toFixed(1);
    const isPk = peakMonth && String(peakMonth.month || '').toLowerCase().startsWith(mn.toLowerCase());
    return '<text class="' + (isPk ? 'pk' : '') + '" x="' + x + '" y="164">' + mn.slice(0, 1) + '</text>';
  }).join('');
  return '<svg class="hmap" viewBox="0 0 880 182" role="img" aria-label="12-month daily prompt heatmap">' + rects + mLabels + '</svg>';
}

function estimateApiUsage(t) {
  const inp = Number(t?.inputTokens || 0);
  const cache = Number(t?.cacheReadTokens || 0);
  const out = Number(t?.outputTokens || 0);
  const apiUsd = Math.round((inp * 3.0 + cache * 0.30 + out * 15.0) / 1e6);
  const cacheSavedUsd = Math.round((cache * 2.70) / 1e6);
  return { apiUsd, cacheSavedUsd };
}

function buildRoastLines(D, apiEst, perDay, weekendPct, peakMonth, topCat, T0, marMin) {
  const t = D.totals, act = D.activity, ph = act.peakHour;
  const auraRoasts = {
    'swarm-conductor': 'Spawning subagent swarms so you never have to read 40 lines of code yourself.',
    'night-owl': 'Your circadian rhythm is completely fictional.',
    'dawn-architect': 'Waking up at dawn just to argue with a linter.',
    'cache-whisperer': 'Re-reading the entire codebase 97 times instead of scrolling up.',
    'terminal-tactician': 'Running commands until tests pass purely by coincidence.',
    'precision-builder': 'Overwriting the same file 400 times and calling it iteration.',
    'deep-explorer': 'Reading half the repo just to change a margin by 2px.',
    'blank-canvas': 'Zero prompts sent — untouched by hype and also untouched by productivity.',
  };
  const marHours = Math.round(marMin / 60);
  const c2Title = weekendPct >= 20 ? 'Zero work-life boundaries.' : act.longestStreak >= 14 ? 'Touch grass, seriously.' : 'Quantity over self-restraint.';
  const c2P = (weekendPct > 0 ? '<b>' + weekendPct + '%</b> weekend coding' : '<b>' + nf(perDay) + ' prompts/day</b>')
    + (D.marathon ? ' and a <b>' + nf(D.marathon.steps) + '-step</b> marathon' + (marHours >= 2 ? ' (' + marHours + 'h straight)' : '') : '')
    + '. Sleep is still free.';
  const c4P = (ph >= 21 || ph < 5)
    ? '<b>Nothing good ships at ' + esc(hr(ph)) + '.</b> You called it "flow state", git blame calls it a warning.'
    : (ph < 12)
      ? '<b>Debugging at ' + esc(hr(ph)) + '.</b> Not even coffee was awake for those prompts.'
      : '<b>Peak hour ' + esc(hr(ph)) + '.</b> Mostly spent telling the agent to try again.';
  const c5bTitle = t.subagentSessions > 0 ? 'All those swarms. Same bugs.' : 'You babysat a terminal loop.';
  const c5bP = t.subagentSessions > 0
    ? '<b>' + nf(t.subagentSessions) + ' swarms</b> burning tokens while you checked your phone.'
    : '<b>' + nf(t.totalToolCalls) + ' tool actions</b> — roughly ' + nf(Math.max(1, Math.round(t.totalToolCalls / Math.max(1, t.userPrompts)))) + ' excuses per prompt.';
  const topProj = (D.topProjects && D.topProjects[0]) ? projLabel(D.topProjects[0].name, 0) : null;
  const c5P = '<b>' + esc(T0.name) + '</b> ' + nf(T0.count) + ' times. Have you considered reading the error first?';
  const auraSub = auraRoasts[D.aura?.id] || auraRoasts['deep-explorer'];

  return {
    c1Title: ['Your year,', 'exposed.'],
    c1P: 'All ' + nf(t.userPrompts) + ' prompts you didn\\'t want to write yourself.',
    c2Title,
    c2P,
    c3Sub: 'of questionable decisions.',
    c3Wp: 'Roughly <b>~$' + nf(apiEst.apiUsd) + '</b> in frontier API usage just to ask "why is this broken".',
    c4P,
    c5bTitle,
    c5bP,
    c5Lead: topProj ? ('Obsessed with ' + esc(topProj) + ' · favorite crutch:') : 'Favorite crutch',
    c5P,
    auraSub,
  };
}

function buildRedditSummaryMarkdown(D) {
  const t = D.totals, act = D.activity;
  const apiEst = estimateApiUsage(t);
  const T0 = D.topTools?.[0] || { name: '—', count: 0 };
  const months = (act.monthly || []).slice(0, 12);
  const pkMonth = months.reduce((b, m) => (!b || (m.prompts || 0) > (b.prompts || 0)) ? m : b, null);
  const perDay = Math.round(t.userPrompts / Math.max(1, act.activeDays));
  const marMin = D.marathon && D.marathon.durationMinutes ? Math.round(D.marathon.durationMinutes) : 0;
  const marDur = marMin >= 60 ? (Math.floor(marMin / 60) + 'h ' + (marMin % 60) + 'm') : (marMin > 0 ? marMin + 'm' : '');
  const lines = [
    '**My Antigravity Wrapped ' + D.year + ' — ' + (D.aura?.name || 'Deep Explorer') + '**',
    '- **Prompts:** ' + nf(t.userPrompts) + ' (' + nf(perDay) + '/day · ' + nf(act.activeDays) + ' active days' + (pkMonth ? ' · peaked ' + pkMonth.month : '') + ' at ' + hr(act.peakHour) + ')',
    '- **Tokens:** ' + big(t.totalTokens) + ' (~$' + nf(apiEst.apiUsd) + ' est. API value · ' + dec1(t.cacheHitRate) + '% cache hit)',
    '- **Tool calls:** ' + nf(t.totalToolCalls) + ' (top: \\x60' + T0.name + '\\x60)',
    '- **Streak / Swarms:** ' + nf(act.longestStreak) + 'd longest streak' + (t.subagentSessions > 0 ? ' · ' + nf(t.subagentSessions) + ' swarms (depth ' + nf(t.maxNestingDepth) + ')' : ''),
  ];
  if (D.marathon) {
    lines.push('- **Longest marathon:** ' + nf(D.marathon.steps) + ' steps' + (marDur ? ' (' + marDur + ')' : ''));
  }
  if (roastMode) {
    const r = buildRoastLines(D, apiEst, perDay, 0, pkMonth, D.toolCategories?.[0], T0, marMin);
    lines.push('', '> Roast: *' + r.auraSub + '*');
  }
  return lines.join('\\n');
}

async function copyRedditSummary() {
  if (!DATA) return;
  const md = buildRedditSummaryMarkdown(DATA);
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(md);
    } else {
      throw new Error('fallback');
    }
  } catch {
    const ta = document.createElement('textarea');
    ta.value = md;
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none;';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch {}
    ta.remove();
  }
  showToast('Copied Reddit summary — paste in comments!');
}

function buildCardsMeta(D) {
  const t = D.totals, act = D.activity, ph = act.peakHour;
  const perDay = Math.round(t.userPrompts / Math.max(1, act.activeDays));
  const wp = Math.max(1, Math.round(t.totalTokens / 750000));
  const apiEst = estimateApiUsage(t);
  const hMax = Math.max(1, ...act.hourlyPrompts);
  const T0 = D.topTools[0] || { name: '—', count: 0 };
  const T1 = D.topTools[1] || null;
  const toolPct = pct(T0.count, t.totalToolCalls);
  const owl = ph >= 21 || ph < 4 ? 'Night owl' : ph < 10 ? 'Early bird' : ph < 17 ? 'Daylight coder' : 'Golden-hour coder';
  const OWL = {
    'Night owl': 'Your best work starts when everyone else logs off.',
    'Early bird': 'Shipping clean code before the stand-up starts.',
    'Daylight coder': 'Steady daytime rhythm. A rare and grounded cadence.',
    'Golden-hour coder': 'You hit your stride as the evening settles in.'
  };
  const archParts = String(D.aura.name || 'Deep Explorer').split(' ');
  const archTail = archParts.pop();
  const archHead = archParts.join(' ');
  const projs = (D.topProjects || []).slice(0, 5);
  const tools = (D.topTools || []).slice(0, 4);
  const cats = (D.toolCategories || []).slice(0, 3);
  const topCat = cats[0] || null;
  const tokPerSession = Math.round(t.totalTokens / Math.max(1, t.sessions));
  const tokPerPrompt = Math.round(t.totalTokens / Math.max(1, t.userPrompts));
  const months = (act.monthly || []).slice(0, 12);
  const peakMonth = months.reduce((best, m) => (!best || (m.prompts || 0) > (best.prompts || 0)) ? m : best, null);
  const mMax = Math.max(1, ...months.map(m => m.prompts || 0));
  const weekendPrompts = (act.weekdayPrompts || [])
    .filter(w => w && (w.day === 'Sat' || w.day === 'Sun'))
    .reduce((acc, w) => acc + (w.prompts || 0), 0);
  const weekendPct = pct(weekendPrompts, Math.max(1, t.userPrompts));
  const toolsPerPrompt = t.userPrompts ? Math.max(1, Math.round((t.totalToolCalls || 0) / t.userPrompts)) : 0;
  const topProjPct = projs[0] ? pct(projs[0].sessions || 0, Math.max(1, t.sessions)) : 0;
  const marMin = D.marathon && D.marathon.durationMinutes ? Math.round(D.marathon.durationMinutes) : 0;
  const marDur = marMin >= 60 ? (Math.floor(marMin / 60) + 'h ' + (marMin % 60) + 'm') : (marMin > 0 ? marMin + 'm' : '');
  const heatmapSvg = renderHeatmapSvg(D.year, act.dailyHeatmap, peakMonth);
  const monthSvg = !heatmapSvg && months.length
    ? '<svg class="mchart" viewBox="0 0 600 120" role="img" aria-label="Monthly prompt cadence">'
      + months.map((m, idx) => {
          const x = 18 + idx * 48;
          const h = Math.max(8, Math.round(((m.prompts || 0) / mMax) * 44));
          const isPk = peakMonth && m.month === peakMonth.month;
          return '<line class="' + (isPk ? 'pk' : '') + '" x1="' + x + '" y1="' + (54 - h) + '" x2="' + x + '" y2="54"/>'
            + '<text class="' + (isPk ? 'pk' : '') + '" x="' + x + '" y="102">' + esc(String(m.month || '').slice(0, 1)) + '</text>';
        }).join('')
      + '</svg>'
    : '';
  const hasSwarm = (t.subagentSessions || 0) > 0;
  const peakBucket = ph >= 5 && ph < 12 ? 'morning' : ph >= 12 && ph < 17 ? 'afternoon' : ph >= 17 && ph < 21 ? 'evening' : 'night';
  const roast = roastMode ? buildRoastLines(D, apiEst, perDay, weekendPct, peakMonth, topCat, T0, marMin) : null;

  return [
    {
      cls: 'card-1',
      fb: 'conic-gradient(from 200deg at 72% 30%, #0d246b, #2b7fff 18%, #34a853 32%, #fbbc04 48%, #ea4335 60%, #8b6eff 76%, #080a0f 90%, #0d246b)',
      fs: 'linear-gradient(200deg, transparent 45%, rgba(8,10,15,.85) 80%)',
      html: '<div class="blk c1-main">'
        + '<p class="m in">' + esc(D.year) + ' · ' + esc(D.timeZone) + (roast ? ' · roast mode' : ' · a year of Antigravity') + '</p>'
        + '<h1 class="t in c1-title" style="--d:1"><span class="fit">' + (roast ? roast.c1Title[0] : 'Your year,') + '</span><span class="fit">' + (roast ? roast.c1Title[1] : 'wrapped.') + '</span></h1>'
        + '<p class="p in c1-p" style="--d:3">' + (roast ? roast.c1P : (nf(t.userPrompts) + ' ' + pl(t.userPrompts, 'prompt') + ' and ' + nf(t.totalToolCalls) + ' tool actions across ' + nf(act.activeDays) + ' active ' + pl(act.activeDays, 'day') + '.')) + '</p>'
        + '<div class="arrow m in" style="--d:5"><span>01</span>' + arrow(260) + '<span>Tap to begin</span></div>'
        + '</div>'
    },
    {
      cls: 'card-2',
      fb: 'linear-gradient(20deg, #080a0f 34%, #063b2b 54%, #34a853 74%, #4fac98 92%)',
      html: '<div class="blk c2-main">'
        + '<div class="c2-left">'
        +   '<h2 class="t fit in c2-title">' + (roast ? roast.c2Title : 'You showed up relentlessly.') + '</h2>'
        +   '<div class="n fit in c2-num" style="--d:1">' + N(t.userPrompts) + '</div>'
        +   '<p class="p in c2-p" style="--d:2">' + (roast ? roast.c2P : ('<b>' + nf(perDay) + ' ' + pl(perDay, 'prompt') + ' a day</b> across ' + nf(act.activeDays) + ' ' + pl(act.activeDays, 'day') + (peakMonth ? ' — peaking in <b>' + esc(peakMonth.month) + '</b>.' : '.'))) + '</p>'
        +   (heatmapSvg ? '<div class="in hmap-wrap" style="--d:3">' + heatmapSvg + '</div>' : (monthSvg ? '<div class="in mchart-wrap" style="--d:3">' + monthSvg + '</div>' : ''))
        + '</div>'
        + '<div class="rows m in" style="--d:3">'
        +   '<div><span>Sessions shipped</span><b>' + N(t.sessions) + '</b></div>'
        +   (peakMonth ? '<div><span>Peak month · ' + esc(peakMonth.month) + '</span><b>' + N(peakMonth.prompts) + ' prompts</b></div>' : '<div><span>Model responses</span><b>' + N(t.modelResponses) + '</b></div>')
        +   (weekendPrompts > 0 ? '<div><span>Weekend coding</span><b>' + N(weekendPct) + '%</b></div>' : '')
        +   '<div><span>Longest marathon</span><b>' + (D.marathon ? nf(D.marathon.steps) + ' steps' + (marDur ? ' · ' + marDur : '') : '—') + '</b></div>'
        + '</div>'
        + '</div>'
    },
    {
      cls: 'card-3',
      lt: true,
      fb: 'radial-gradient(circle at 66% 54%, #2b7fff 0 16%, #34a853 22%, #fbbc04 28%, #ea4335 34%, #f5f8fd 46%, #e4ecfb 68%, #080a0f)',
      html: '<div class="blk ink c3-top">'
        + '<div style="display:flex;align-items:baseline;gap:14px"><span class="n c3-num">' + N(t.totalTokens, 'bigN') + '</span><span class="t in c3-unit">' + esc(bigU(t.totalTokens, true)) + '</span></div>'
        + '<h2 class="t in c3-sub" style="--d:1">' + (roast ? roast.c3Sub : 'tokens processed.') + '</h2>'
        + '<p class="p in c3-wp" style="--d:2">' + (roast ? roast.c3Wp : ('Roughly <i>War and Peace</i> <b>' + nf(wp) + ' ' + pl(wp, 'time') + '</b> over.')) + '</p>'
        + '</div>'
        + '<div class="blk c3-bot">'
        +   '<p class="p in" style="--d:3">' + (t.cacheHitRate >= 50 ? ('<b>' + esc(t.cacheHitRate) + '%</b> recalled from instant cache' + (apiEst.cacheSavedUsd > 0 ? ' — saving <b>~$' + nf(apiEst.cacheSavedUsd) + '</b> in cold reads.' : ' — huge context without cold starts.')) : 'Fresh context streamed at <b>' + big(tokPerPrompt) + ' tokens</b> per prompt.') + '</p>'
        +   '<div class="rows m in" style="--d:4">'
        +     '<div><span>Input context</span><b>' + N(t.inputTokens, 'big') + '</b></div>'
        +     '<div><span>Cached reads</span><b>' + N(t.cacheReadTokens, 'big') + '</b></div>'
        +     '<div><span>Generated output</span><b>' + N(t.outputTokens, 'big') + '</b></div>'
        +     '<div><span>Average per session</span><b>' + N(tokPerSession, 'big') + '</b></div>'
        +     (apiEst.apiUsd > 0 ? '<div><span>Est. API value</span><b>' + N(apiEst.apiUsd, 'usd') + '</b></div>' : '')
        +   '</div>'
        + '</div>'
    },
    {
      cls: 'card-4' + (SHOT || quizRevealed ? '' : ' quiz-locked'),
      fb: 'radial-gradient(circle at 60% 34%, #080a0f 0 15%, #f5f8fd 16%, #fbbc04 22%, #ff7b24 30%, #ea4335 42%, #080a0f 60%)',
      html: renderDialSvg(act, ph, hMax, false)
        + renderDialSvg(act, ph, hMax, true)
        + '<div class="blk c4-main">'
        +   '<div class="quiz-wrap" data-answer="' + peakBucket + '">'
        +     '<p class="m">Quick guess before the reveal</p>'
        +     '<h2 class="quiz-title">When do you ship your best code?</h2>'
        +     '<div class="quiz-btns">'
        +       '<button class="quiz-btn" type="button" data-guess="morning">Dawn Shift<span>5 AM – 11 AM</span></button>'
        +       '<button class="quiz-btn" type="button" data-guess="afternoon">Daylight Flow<span>12 PM – 4 PM</span></button>'
        +       '<button class="quiz-btn" type="button" data-guess="evening">Golden Hour<span>5 PM – 8 PM</span></button>'
        +       '<button class="quiz-btn" type="button" data-guess="night">Night Owl<span>9 PM – 4 AM</span></button>'
        +     '</div>'
        +   '</div>'
        +   '<div class="c4-reveal">'
        +     '<div class="quiz-verdict" id="quiz-verdict"' + (quizVerdictText ? '' : ' hidden') + '>' + esc(quizVerdictText) + '</div>'
        +     '<p class="m in">Peak hour · ' + nf(act.hourlyPrompts[ph] || 0) + ' ' + pl(act.hourlyPrompts[ph] || 0, 'prompt') + '</p>'
        +     '<div class="in c4-num-wrap" style="--d:1"><span class="n" style="display:inline">' + esc(hr(ph).split(' ')[0]) + '</span><span class="t" style="font-size:.36em;margin-left:.2em">' + esc(hr(ph).split(' ')[1]) + '</span></div>'
        +     '<p class="p in c4-p" style="--d:2">' + (roast ? roast.c4P : ('<b>' + esc(owl) + '.</b> ' + esc(OWL[owl]))) + '</p>'
        +     '<div class="spec m in" style="--d:3">'
        +       '<span>Longest streak</span><b>' + N(act.longestStreak) + ' ' + pl(act.longestStreak, 'day') + '</b>'
        +       '<span>Busiest weekday</span><b>' + esc(act.peakWeekday) + '</b>'
        +       '<span>Record day</span><b>' + (act.busiestDay ? esc(dayFmt(act.busiestDay.date)) + ' · ' + N(act.busiestDay.prompts) + ' ' + pl(act.busiestDay.prompts, 'prompt') : '—') + '</b>'
        +     '</div>'
        +   '</div>'
        + '</div>'
    },
    {
      cls: 'card-5b',
      fb: 'linear-gradient(145deg, #080a0f 18%, #3b0d19 46%, #ea4335 72%, #ff6b4a 92%)',
      html: '<div class="blk c2-main">'
        + '<div class="c2-left">'
        +   '<h2 class="t fit in c2-title">' + (roast ? roast.c5bTitle : (hasSwarm ? 'Your agent swarm scaled up.' : 'Every prompt set tools in motion.')) + '</h2>'
        +   '<div class="n fit in c2-num" style="--d:1">' + N(hasSwarm ? t.subagentSessions : t.totalToolCalls) + '</div>'
        +   '<p class="p in c2-p" style="--d:2">' + (roast ? roast.c5bP : (hasSwarm ? '<b>subagent swarms</b> up to depth <b>' + nf(t.maxNestingDepth) + '</b> — roughly <b>' + nf(toolsPerPrompt) + ' tool actions</b> per prompt.' : '<b>tool calls executed</b> — roughly <b>' + nf(toolsPerPrompt) + ' actions</b> per prompt.')) + '</p>'
        + '</div>'
        + '<div class="rows m in" style="--d:3">'
        +   '<div><span>Total tool calls</span><b>' + N(t.totalToolCalls) + '</b></div>'
        +   '<div><span>Model responses</span><b>' + N(t.modelResponses) + '</b></div>'
        +   (cats[0] ? '<div><span>Top focus · ' + esc(cats[0].category) + '</span><b>' + N(cats[0].percentage, 'dec1') + '%</b></div>' : '')
        +   (cats[1] ? '<div><span>Second focus · ' + esc(cats[1].category) + '</span><b>' + N(cats[1].percentage, 'dec1') + '%</b></div>' : '')
        + '</div>'
        + '</div>'
    },
    {
      cls: 'card-5',
      fb: 'linear-gradient(125deg, #080a0f 24%, #0a1a4e 52%, #2b7fff 78%, #56b4ff)',
      fs: 'linear-gradient(90deg, rgba(8,10,15,.88) 30%, rgba(8,10,15,.48))',
      html: '<div class="blk c5-top">'
        + '<p class="m in">' + (topProjPct ? 'Top workspace pulled <b>' + topProjPct + '%</b> of your sessions' : 'Where the year went · by sessions') + '</p>'
        + '<ol class="pl">'
        + (projs.length ? projs.map((p, k) => '<li class="in" style="--d:' + (k + 1) + '"><span class="m">' + pad(k + 1) + ' · ' + N(p.sessions) + ' ' + pl(p.sessions, 'session') + '</span><span class="t fit pl-' + k + '">' + esc(projLabel(p.name, k)) + '</span></li>').join('') : '<li class="in"><span class="t" style="font-size:56px">' + (D.browserImported ? (nf(t.sessions) + ' local sessions') : 'Local sessions') + '</span></li>')
        + '</ol>'
        + '</div>'
        + '<div class="blk c5-bot">'
        +   '<p class="m in" style="--d:6">' + (roast ? roast.c5Lead : 'Lead instrument') + '</p>'
        +   '<div class="n fit in c5-tool" style="--d:7">' + esc(T0.name) + '</div>'
        +   '<p class="p in c5-p" style="--d:8">' + (roast ? roast.c5P : ('called <b>' + nf(T0.count) + '</b> times — <b>' + toolPct + '%</b> of all tool calls.')) + '</p>'
        +   (T1 ? '<p class="m fit in c5-more" style="--d:9">With ' + tools.slice(1).map(x => '<b>' + esc(x.name) + '</b> ' + nf(x.count)).join(' · ') + '</p>' : '')
        + '</div>'
    },
    {
      cls: 'card-6',
      fb: 'radial-gradient(circle at 50% 36%, #8b6eff, #c471ed 32%, #1e0d4d 60%, #080a0f)',
      fs: 'linear-gradient(180deg, transparent 40%, rgba(8,10,15,.92) 64%)',
      html: buildAuraEmblem(D.aura.id)
        + '<div class="blk c6-main">'
        +   '<p class="m in" style="--d:1">' + (roast ? 'Your coding aura · roasted' : 'Your coding aura') + '</p>'
        +   '<h2 class="in" style="--d:1;margin-top:20px">' + (archHead ? '<span class="t c6-head">' + esc(archHead) + '</span>' : '') + '<span class="n fit c6-tail">' + esc(archTail) + '</span></h2>'
        +   '<p class="p in c6-p" style="--d:2">' + esc(roast ? roast.auraSub : D.aura.subtitle) + '</p>'
        +   '<div class="rows m in" style="--d:3">'
        +     '<div><span>Subagent swarms</span><b>' + N(t.subagentSessions) + ' · depth ' + nf(t.maxNestingDepth) + '</b></div>'
        +     '<div><span>Total tool calls</span><b>' + N(t.totalToolCalls) + '</b></div>'
        +     (topCat ? '<div><span>Primary focus</span><b>' + esc(topCat.category) + ' · ' + N(topCat.percentage, 'dec1') + '%</b></div>' : '<div><span>Daily cadence</span><b>' + N(perDay) + ' / day</b></div>')
        +   '</div>'
        + '</div>'
    },
    {
      cls: 'card-7',
      fb: 'conic-gradient(from 250deg at 40% 20%, #2b7fff, #4fac98, #34a853, #fbbc04, #ea4335, #8b6eff, #080a0f, #2b7fff)',
      fs: 'linear-gradient(180deg, transparent 30%, #080a0f 42%)',
      html: '<div class="blk c7-top">'
        + '<p class="m in" style="color:var(--ice)">' + (roast ? 'My year in Antigravity · roasted' : 'My year in Antigravity') + '</p>'
        + '<div class="n fit in c7-year" style="--d:1">' + N(D.year, 'rawInt') + '</div>'
        + '</div>'
        + '<div class="blk c7-bot">'
        +   '<div class="c7-head">'
        +     '<h2 class="t fit in c7-aura" style="--d:2">' + esc(D.aura.name) + '</h2>'
        +     '<p class="p in c7-sub" style="--d:2">' + esc(roast ? roast.auraSub : D.aura.subtitle) + '</p>'
        +   '</div>'
        +   '<p class="sum-p in" style="--d:3"><b>' + N(t.userPrompts) + '</b> ' + pl(t.userPrompts, 'prompt') + '. <b>' + N(t.totalTokens, 'big') + '</b> tokens' + (apiEst.apiUsd > 0 ? ' (<b>' + N(apiEst.apiUsd, 'usd') + '</b> eq.)' : '') + '. <b>' + N(t.cacheHitRate, 'dec1') + '%</b> cache hit. <b>' + N(act.activeDays) + '</b> active ' + pl(act.activeDays, 'day') + (peakMonth ? '. Peaked in <b>' + esc(peakMonth.month) + '</b>' : '') + ' at <b>' + N(ph, 'hrNum') + ' ' + esc(hr(ph).split(' ')[1]) + '</b>.</p>'
        +   '<div class="cols m in" style="--d:4">'
        +     '<div><p>Top workspaces</p><ol>' + (projs.length ? projs.map((p, k) => '<li>' + pad(k + 1) + ' ' + esc(projLabel(p.name, k)) + '</li>').join('') : '<li>' + nf(t.sessions) + ' local sessions</li>') + '</ol></div>'
        +     '<dl><dt>Top Tool</dt><dd>' + esc(T0.name) + '</dd><dt>Swarms</dt><dd>' + N(t.subagentSessions) + ' runs</dd><dt>Streak</dt><dd>' + N(act.longestStreak) + ' days</dd></dl>'
        +   '</div>'
        +   '<div class="sum-actions in" style="--d:4">'
        +     '<div class="theme-bar" role="group" aria-label="Summary card palette">'
        +       '<button class="theme-btn' + (summaryTheme === 0 ? ' on' : '') + '" type="button" data-theme="0"><i style="background:linear-gradient(135deg,#2b7fff,#34a853,#fbbc04,#ea4335)"></i><span>Antigravity</span></button>'
        +       '<button class="theme-btn' + (summaryTheme === 1 ? ' on' : '') + '" type="button" data-theme="1"><i style="background:#5a7599"></i><span>Obsidian</span></button>'
        +       '<button class="theme-btn' + (summaryTheme === 2 ? ' on' : '') + '" type="button" data-theme="2"><i style="background:#fbbc04"></i><span>Solar</span></button>'
        +       '<button class="theme-btn' + (summaryTheme === 3 ? ' on' : '') + '" type="button" data-theme="3"><i style="background:#8b6eff"></i><span>Violet</span></button>'
        +     '</div>'
        +     '<button class="reddit-btn" id="btn-copy-reddit" type="button"><span>Copy for Reddit</span></button>'
        +   '</div>'
        + '</div>'
    }
  ];
}

const VS = '#version 300 es\\nlayout(location=0) in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FS = \`#version 300 es
precision highp float;
uniform vec2 R; uniform float T, K, G; uniform int A, B, C;
out vec4 o;
const vec3 OBS=vec3(.031,.039,.059), NAVY=vec3(.051,.141,.440), AZUR=vec3(.169,.498,1.000);
const vec3 CYAN=vec3(.498,.725,1.000), TEAL=vec3(.235,.710,.635), GRN=vec3(.204,.698,.384);
const vec3 AMB=vec3(.984,.737,.055), COR=vec3(.918,.282,.224), ROSE=vec3(.722,.404,.604);
const vec3 VIO=vec3(.565,.388,.969), ICE=vec3(.957,.969,.988);
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+1.), f.x), f.y); }
vec2 flow(vec2 p, float t, float a, float k){
  for (int i = 1; i < 6; i++){ float f = float(i);
    p.x += a/f * sin(f*k*p.y + t + f*1.7);
    p.y += a/f * cos(f*k*p.x + t*.8 + f*2.3); }
  return p; }
float streak(float x, float e){ return pow(.5 + .5*sin(x), e); }

vec2 orgMove(float t, vec2 seed){
  return vec2(
    .09*sin(t*.71 + seed.x) + .05*cos(t*1.17 + seed.y*1.7) + .03*sin(t*1.83 + seed.x*2.3),
    .08*cos(t*.63 + seed.y) + .05*sin(t*1.09 - seed.x*1.5) + .03*cos(t*1.67 + seed.y*2.1)
  );
}
vec2 orgWarp(vec2 uv, float t){
  return uv + .052*vec2(
    sin(t*.85 + uv.y*2.6) + .5*cos(t*1.25 - uv.x*2.0),
    cos(t*.74 + uv.x*2.4) + .5*sin(t*1.15 + uv.y*2.1)
  );
}
// Signature Antigravity palette helper: ~60% Cobalt Blue body with luminous Green -> Amber -> Coral crown & Violet flank
vec3 agAura(vec2 p, vec2 anchor, vec2 scale, float t){
  vec2 sc = 1.0 / max(vec2(.08), scale);
  vec2 cB1 = anchor + scale * vec2(.00, .18) + orgMove(t, vec2(1.1, 2.3)) * .65;
  vec2 cB2 = anchor + scale * vec2(-.30, .10) + orgMove(t, vec2(3.7, 0.9)) * .55;
  vec2 cB3 = anchor + scale * vec2(.28, .12) + orgMove(t, vec2(5.2, 4.1)) * .55;
  vec2 cG  = anchor + scale * vec2(-.20, -.20) + orgMove(t, vec2(2.4, 5.7)) * .70;
  vec2 cY  = anchor + scale * vec2(.02, -.26) + orgMove(t, vec2(4.6, 1.8)) * .70;
  vec2 cR  = anchor + scale * vec2(.22, -.16) + orgMove(t, vec2(6.1, 3.2)) * .70;
  vec2 cV  = anchor + scale * vec2(.32, .08) + orgMove(t, vec2(0.8, 4.9)) * .55;
  float wB = max(exp(-dot((p-cB1)*sc*1.1,(p-cB1)*sc*1.1)), max(exp(-dot((p-cB2)*sc*1.4,(p-cB2)*sc*1.4)), exp(-dot((p-cB3)*sc*1.4,(p-cB3)*sc*1.4))));
  float wG = exp(-dot((p-cG)*sc*2.5,(p-cG)*sc*2.5));
  float wY = exp(-dot((p-cY)*sc*2.8,(p-cY)*sc*2.8));
  float wR = exp(-dot((p-cR)*sc*2.5,(p-cR)*sc*2.5));
  float wV = exp(-dot((p-cV)*sc*2.4,(p-cV)*sc*2.4));
  vec3 c = mix(NAVY*.92, AZUR, clamp(wB * 1.15, 0., .96));
  c = mix(c, VIO*.88, clamp(wV * .42, 0., .40));
  c = mix(c, mix(TEAL, GRN, .68), clamp(wG * .86, 0., .82));
  c = mix(c, AMB, clamp(wY * .90, 0., .86));
  c = mix(c, COR, clamp(wR * .86, 0., .82));
  return c;
}
// Focused single-hue liquid-silk aurora using organic motion for distinct per-card Antigravity spectrum chapters
vec3 monoAura(vec2 p, vec2 anchor, vec2 scale, float t, vec3 deepC, vec3 midC, vec3 hiC, vec3 rimC){
  vec2 sc = 1.0 / max(vec2(.08), scale);
  vec2 c1 = anchor + scale * vec2(.00, .12) + orgMove(t, vec2(1.4, 2.9)) * .68;
  vec2 c2 = anchor + scale * vec2(-.28, -.08) + orgMove(t, vec2(4.2, 1.3)) * .64;
  vec2 c3 = anchor + scale * vec2(.24, -.16) + orgMove(t, vec2(2.7, 5.1)) * .66;
  vec2 c4 = anchor + scale * vec2(.02, -.24) + orgMove(t, vec2(5.8, 3.6)) * .70;
  float w1 = max(exp(-dot((p-c1)*sc*1.1,(p-c1)*sc*1.1)), exp(-dot((p-c2)*sc*1.35,(p-c2)*sc*1.35)));
  float w2 = exp(-dot((p-c3)*sc*1.85,(p-c3)*sc*1.85));
  float w3 = exp(-dot((p-c4)*sc*2.65,(p-c4)*sc*2.65));
  vec3 c = mix(deepC, midC, clamp(w1 * 1.12, 0., .96));
  c = mix(c, hiC, clamp(w2 * .86, 0., .84));
  c = mix(c, rimC, clamp(w3 * .72, 0., .68));
  return c;
}

vec3 s0(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .68;
  vec2 p = orgWarp(uv, tm);
  vec2 anc = wide ? vec2(.66, .34) : vec2(.50, .30);
  vec2 scl = wide ? vec2(.54 / max(.8, asp * .62), .48) : vec2(.78, .38);
  vec3 c = agAura(p, anc, scl, tm);
  float mask = wide ? smoothstep(.98, .32, uv.y*.86 + (1. - uv.x)*.66) : smoothstep(1.62, .78, q.y + (1. - q.x)*.42);
  return mix(OBS, c, mask); }
vec3 s1(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .64;
  vec2 p = orgWarp(uv, tm + 7.2);
  vec2 anc = wide ? vec2(.68, .36) : vec2(.52, .26);
  vec2 scl = wide ? vec2(.52 / max(.8, asp * .62), .46) : vec2(.76, .34);
  vec3 c = monoAura(p, anc, scl, tm + 7.2, vec3(.024,.231,.169), GRN, TEAL*1.12, vec3(.66,.88,.39));
  float mask = wide ? smoothstep(.96, .30, uv.y*.88 + (1. - uv.x)*.60) : smoothstep(.80, .20, uv.y + (1. - uv.x)*.22);
  return mix(OBS, c, mask); }
vec3 s2(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float tm = t * .52;
  vec2 w = flow(wide ? uv * vec2(R.x / R.y, 1.) : q, tm*.55, .045, 2.0);
  float v = wide ? (uv.y + .04*sin(w.x*2.2 + w.y*1.6 + tm*.4)) : (w.y*.62 + w.x*.3);
  vec3 c = mix(ICE, mix(ICE, CYAN, .20), smoothstep(.18, .50, v));
  c = mix(c, OBS, wide ? smoothstep(.40, .58, v) : smoothstep(.42, .74, v));
  vec2 ce = wide ? vec2((.74 + .045*sin(tm*.75)) * R.x, (.48 + .04*cos(tm*.6)) * R.y) : vec2(.65 + .035*sin(tm*.75), .68 + .035*cos(tm*.6));
  float S = wide ? min(.46 * R.y, .28 * R.x) : 1.0;
  vec2 d = wide ? ((uv * R - ce) / S + .04*sin(w*3.)) : (w - ce);
  float ca = cos(tm*.28), sa = sin(tm*.28);
  vec2 dr = vec2(d.x*ca - d.y*sa, d.x*sa + d.y*ca);
  float r = length(d);
  vec3 oc = mix(NAVY, AZUR, smoothstep(.45, -.45, dr.y));
  oc = mix(oc, GRN*.95, smoothstep(-.02, -.38, dr.x) * smoothstep(.04, -.34, dr.y) * .80);
  oc = mix(oc, AMB, smoothstep(.14, -.38, dr.y) * (1. - smoothstep(-.05, .28, dr.x)*.45) * .84);
  oc = mix(oc, COR*.98, smoothstep(.10, -.32, dr.y) * smoothstep(.00, .35, dr.x) * .84);
  oc = mix(oc, VIO*.90, smoothstep(.08, .42, dr.x) * smoothstep(-.1, .35, dr.y) * .52);
  oc *= mix(1., .22, smoothstep(-.02, .42, d.y - d.x*.15));
  c = mix(c, oc, wide ? smoothstep(.88, .44, r) : smoothstep(.43, .2, r));
  c += ICE * .14 * smoothstep(wide ? .24 : .12, .0, length(d + vec2(wide ? .22 : .12, wide ? .24 : .14)));
  return c; }
vec3 s3(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float S = wide ? min(.82 * R.y, .46 * R.x) : 1.0;
  vec2 ce = wide ? vec2(.70 * R.x, .50 * R.y) : vec2(0.6019, 0.6111);
  vec2 d = wide ? (flow((uv * R - ce) / S, t*.48, .018, 3.6)) : (flow(q, t*.48, .016, 3.8) - ce);
  float r = length(d), a = atan(d.y, d.x), R0 = wide ? 0.22 : 0.2778;
  float n = .5 + .5*sin(a*3. + t*.65 + 1.3*sin(a*5. - t*.48)), m = .5 + .5*sin(a - 2.2 + t*.38);
  float I = r > R0 ? exp(-(r - R0) * ((wide ? 3.8 : 3.2) + 7.*n)) : exp(-(R0 - r) * 46.);
  I *= .35 + .65*m;
  vec3 c = mix(OBS, vec3(.22,.07,.04), smoothstep(.15, 1.5, wide ? uv.y : q.y)*.42);
  c = mix(c, vec3(.78,.24,.09), smoothstep(.05, .42, I));
  c = mix(c, COR, smoothstep(.24, .56, I) * .82);
  c = mix(c, vec3(1.0,.48,.14), smoothstep(.42, .72, I) * .86);
  c = mix(c, AMB, smoothstep(.60, .86, I));
  c = mix(c, ICE, smoothstep(.88, 1., I));
  return c; }
vec3 s4(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .66;
  vec2 p = orgWarp(uv, tm + 14.5);
  vec2 anc = wide ? vec2(.72, .46) : vec2(.50, .30);
  vec2 scl = wide ? vec2(.52 / max(.8, asp * .62), .48) : vec2(.78, .38);
  vec3 c = monoAura(p, anc, scl, tm + 14.5, vec3(.23,.05,.10), COR*.95, vec3(1.0,.42,.29), ROSE*1.08);
  float lit = wide ? smoothstep(.06, .78, p.x) : smoothstep(.86, .20, uv.y);
  return mix(OBS, c, lit * .94); }
vec3 s5(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .68;
  float S = wide ? min(.84 * R.y, .46 * R.x) : 1.0;
  vec2 orb = vec2(.03*sin(tm*.65), .03*cos(tm*.55));
  vec2 ce = wide ? vec2((.70 + orb.x) * R.x, (.50 + orb.y) * R.y) : vec2(.50 + orb.x, .58 + orb.y);
  vec2 d = wide ? ((uv * R - ce) / S) : (q - ce);
  float r = length(d);
  vec2 p = orgWarp(uv, tm + 21.3);
  vec2 anc = wide ? vec2(.70, .50) : vec2(.50, .33);
  vec2 scl = wide ? vec2(.44 / max(.8, asp * .62), .44) : vec2(.70, .32);
  vec3 c = monoAura(p, anc, scl, tm + 21.3, vec3(.12,.05,.30), VIO, vec3(.77,.44,.93), vec3(.65,.78,1.0));
  c = mix(c, mix(VIO, ICE, .48), exp(-r*(wide ? 11. : 13.)) * .68);
  float fall = wide ? smoothstep(.82, .18, r) : (smoothstep(.74, .2, r) * smoothstep(1.2, .78, q.y));
  return mix(OBS, c, fall); }
vec3 s6(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .66;
  vec2 p = orgWarp(uv, tm + 3.8);
  vec2 anc = wide ? vec2(.54, .24) : vec2(.50, .21);
  vec2 scl = wide ? vec2(.62 / max(.8, asp * .62), .34) : vec2(.80, .30);
  vec3 c = C == 1 ? monoAura(p, anc, scl, tm + 3.8, vec3(.08,.11,.17), vec3(.19,.26,.40), CYAN*.82, ICE*.75)
       : C == 2 ? monoAura(p, anc, scl, tm + 3.8, vec3(.32,.11,.03), COR*.94, AMB, vec3(1.,.86,.45))
       : C == 3 ? monoAura(p, anc, scl, tm + 3.8, vec3(.12,.05,.30), VIO, ROSE*1.08, CYAN*.90)
       : agAura(p, anc, scl, tm + 3.8);
  float m = wide ? smoothstep(.46, .16, uv.y + .035*sin(p.x*3.0 + tm)) : smoothstep(.72, .42, q.y + .03*sin(p.x*3.0 + tm));
  return mix(OBS, c, m); }
vec3 s7(vec2 q, vec2 uv, float t){
  bool wide = R.x > R.y;
  float asp = R.x / R.y, tm = t * .64;
  vec2 p = orgWarp(uv, tm + 11.1);
  vec2 anc = wide ? vec2(.72, .48) : vec2(.52, .32);
  vec2 scl = wide ? vec2(.54 / max(.8, asp * .62), .48) : vec2(.78, .38);
  vec3 c = monoAura(p, anc, scl, tm + 11.1, NAVY, AZUR, CYAN, ICE*.82);
  float lit = wide ? smoothstep(.04, .75, p.x) : (.55 + .45*smoothstep(.95, .20, uv.y));
  return mix(OBS, c, lit * .90); }
vec3 scene(int i, vec2 q, vec2 uv, float t){
  if (i == 0) return s0(q, uv, t); if (i == 1) return s1(q, uv, t); if (i == 2) return s2(q, uv, t); if (i == 3) return s3(q, uv, t);
  if (i == 4) return s4(q, uv, t); if (i == 5) return s7(q, uv, t); if (i == 6) return s5(q, uv, t); return s6(q, uv, t); }
void main(){
  vec2 uv = gl_FragCoord.xy / R; uv.y = 1. - uv.y;
  vec2 q = vec2(uv.x, uv.y * R.y / R.x);
  vec3 c = K >= 1. ? scene(B, q, uv, T) : K <= 0. ? scene(A, q, uv, T) : mix(scene(A, q, uv, T), scene(B, q, uv, T), K);
  vec2 gp = gl_FragCoord.xy / max(1., R.x / 1080. * 1.7) + G * vec2(37.1, 17.3);
  float g = .62*vn(gp) + .38*h1(gl_FragCoord.xy + G*7.7);
  vec3 gc = vec3(g) + .35*(vec3(h1(gp + 3.1), h1(gp + 5.7), h1(gp + 9.2)) - .5);
  float l = dot(c, vec3(.3, .59, .11));
  c += (gc - .5) * (.03 + .05*l*(1. - l)*4.);
  o = vec4(clamp(c, 0., 1.), 1.); }\`;

${buildCanvasExportScript()}
${mode === 'demo' ? buildBrowserScannerScript() : ''}

// Ambient liquid-silk background shader (same fluid motion as landing page in cool charcoal-slate tones)
const bgCv = document.getElementById('bg-silk');
let bgGl = null, bgU = {}, bgLastDraw = 0;
try {
  bgGl = (bgCv && !SHOT && !/[?&]nogl/.test(location.search))
    ? bgCv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' })
    : null;
  if (bgGl) {
    const BG_FS = \`#version 300 es
precision highp float;
uniform vec2 R; uniform float T;
out vec4 o;
const vec3 OBS=vec3(.031,.039,.059), DEEP=vec3(.048,.082,.180), STEEL=vec3(.098,.168,.320);
const vec3 MIST=vec3(.190,.305,.520), SILVER=vec3(.620,.720,.880);
vec2 flow(vec2 p, float t, float a, float k){
  for (int i = 1; i < 6; i++){ float f = float(i);
    p.x += a/f * sin(f*k*p.y + t + f*1.7);
    p.y += a/f * cos(f*k*p.x + t*.8 + f*2.3); }
  return p; }
void main(){
  vec2 uv = gl_FragCoord.xy / R; uv.y = 1. - uv.y;
  float asp = R.x / R.y, tm = T * .24;
  vec2 p = uv + vec2(.04*sin(tm*.8 + uv.y*2.1), .035*cos(tm*.65 + uv.x*1.9));
  vec2 c1 = vec2(.70 + .08*sin(tm*.55), .32 + .06*cos(tm*.48));
  vec2 c2 = vec2(.30 + .07*cos(tm*.49), .72 + .06*sin(tm*.58));
  float w1 = exp(-dot((p - c1) * vec2(asp*1.6, 1.8), (p - c1) * vec2(asp*1.6, 1.8)));
  float w2 = exp(-dot((p - c2) * vec2(asp*1.8, 2.0), (p - c2) * vec2(asp*1.8, 2.0)));
  vec3 c = OBS;
  c = mix(c, DEEP, clamp(w1*.9 + w2*.7, 0., 1.));
  c = mix(c, STEEL, clamp(w1 * .72, 0., .72));
  c = mix(c, MIST, clamp(w1 * w1 * .48, 0., .45));
  c += SILVER * .08 * exp(-length(p - c1) * 2.8);
  o = vec4(c, 1.); }\`;
    const bsh = (type, src) => { const s = bgGl.createShader(type); bgGl.shaderSource(s, src); bgGl.compileShader(s);
      if (!bgGl.getShaderParameter(s, bgGl.COMPILE_STATUS)) throw new Error(bgGl.getShaderInfoLog(s)); return s; };
    const bpr = bgGl.createProgram(); bgGl.attachShader(bpr, bsh(bgGl.VERTEX_SHADER, VS)); bgGl.attachShader(bpr, bsh(bgGl.FRAGMENT_SHADER, BG_FS)); bgGl.linkProgram(bpr);
    if (!bgGl.getProgramParameter(bpr, bgGl.LINK_STATUS)) throw new Error(bgGl.getProgramInfoLog(bpr));
    bgGl.useProgram(bpr); bgGl.bindBuffer(bgGl.ARRAY_BUFFER, bgGl.createBuffer());
    bgGl.bufferData(bgGl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), bgGl.STATIC_DRAW);
    bgGl.enableVertexAttribArray(0); bgGl.vertexAttribPointer(0, 2, bgGl.FLOAT, false, 0, 0);
    bgU.R = bgGl.getUniformLocation(bpr, 'R'); bgU.T = bgGl.getUniformLocation(bpr, 'T');
  }
} catch { bgGl = null; }

const loadingWrap = document.getElementById('loading-wrap');
const emptyWrap = document.getElementById('empty-wrap');

function sizeBgSilk() {
  if (!bgGl || !bgCv) return;
  const w = Math.max(2, Math.min(260, Math.round(innerWidth * 0.25)));
  const h = Math.max(2, Math.round(w * innerHeight / Math.max(1, innerWidth)));
  if (bgCv.width !== w || bgCv.height !== h) { bgCv.width = w; bgCv.height = h; }
}

function drawBgSilk(now, force = false) {
  if (!bgGl || document.hidden || RM) return;
  const showingOverlay = (loadingWrap && !loadingWrap.hidden) || (emptyWrap && !emptyWrap.hidden);
  if (!showingOverlay && html.classList.contains('desktop-wide')) return;
  if (!force && !showingOverlay && paused) return;
  if (!force && now - bgLastDraw < 62) return;
  bgLastDraw = now;
  bgGl.viewport(0, 0, bgCv.width, bgCv.height);
  bgGl.uniform2f(bgU.R, bgCv.width, bgCv.height);
  bgGl.uniform1f(bgU.T, 40 + (now / 1000) % 1000);
  bgGl.drawArrays(bgGl.TRIANGLES, 0, 3);
}
sizeBgSilk();
drawBgSilk(performance.now(), true);

const cv = document.getElementById('gl');
let gl = null, U = {}, sA = 0, sB = 0, mixT0 = -1e9, dirty = true, lastDraw = 0;
try {
  gl = /[?&]nogl/.test(location.search) ? null : cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['R', 'T', 'K', 'G', 'A', 'B', 'C']) U[n] = gl.getUniformLocation(pr, n);
    cv.addEventListener('webglcontextlost', () => { gl = null; html.classList.add('nogl'); });
  }
} catch (e) { gl = null; }
html.classList.toggle('nogl', !gl);

function drawGl(now) {
  if (!gl || document.hidden) return;
  const inMix = !RM && (now - mixT0) < 1150;
  const frameGap = inMix ? 24 : 40;
  if (!dirty && (RM || paused || now - lastDraw < frameGap)) return;
  lastDraw = now; dirty = false;
  paint(now, RM ? 1 : Math.min(1, (now - mixT0) / 1100));
}

function paint(now, k) {
  gl.viewport(0, 0, cv.width, cv.height);
  gl.uniform2f(U.R, cv.width, cv.height);
  gl.uniform1f(U.T, RM ? 40 : 40 + (now / 1000) % 1000);
  gl.uniform1f(U.G, 7);
  gl.uniform1i(U.A, sA); gl.uniform1i(U.B, sB); gl.uniform1i(U.C, summaryTheme); gl.uniform1f(U.K, k * k * (3 - 2 * k));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

const grainTile = (() => {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const w = Math.random() < .45;
    d[i] = d[i + 1] = d[i + 2] = w ? 255 : 0;
    d[i + 3] = Math.pow(Math.random(), 1.4) * (w ? 25 : 44);
  }
  x.putImageData(im, 0, 0);
  const grainEl = document.querySelector('.grain');
  if (grainEl) grainEl.style.backgroundImage = 'url(' + c.toDataURL() + ')';
  return c;
})();

const stage = document.getElementById('stage');
const deck = document.getElementById('deck');
const barsEl = document.getElementById('bars');
const folio = document.getElementById('folio');

let META = [], cards = [], fills = [];
const DUR = 7000;
let cur = -1, elapsed = 0, last = performance.now(), held = false, paused = RM, downAt = 0;

let _cntSeq = 0;
function countUp(card) {
  if (RM || !card) return;
  const seq = ++_cntSeq;
  card.querySelectorAll('.cnt').forEach(el => {
    const v = +el.dataset.v, f = el.dataset.f, t0 = performance.now();
    const inEl = el.closest('.in');
    const d = inEl ? (parseInt(inEl.style.getPropertyValue('--d') || '0', 10) || 0) : 0;
    const delayMs = Math.max(0, Math.min(4, d)) * 120 + 360;
    el._cntRun = seq;
    el.textContent = formatCounterAt(v, f, 0);
    const step = now => {
      if (el._cntRun !== seq) return;
      let p = Math.min(1, Math.max(0, (now - t0 - delayMs) / 1450)); p = 1 - Math.pow(1 - p, 3);
      if (p < 1 && card.classList.contains('on')) { el.textContent = formatCounterAt(v, f, p); requestAnimationFrame(step); }
      else el.textContent = F[f](v);
    };
    requestAnimationFrame(step);
  });
}

function fitText(keepCounterText = false) {
  const cntEls = [...document.querySelectorAll('.cnt')];
  const prevTexts = keepCounterText ? cntEls.map(el => el.textContent) : null;
  cntEls.forEach(c => { c.textContent = F[c.dataset.f](+c.dataset.v); });
  const fitEls = [...document.querySelectorAll('.fit')];
  for (const e of fitEls) e.style.fontSize = '';
  for (const e of fitEls) {
    const cw = e.clientWidth, sw = e.scrollWidth;
    if (cw > 0 && sw > cw + 2) {
      let fs = parseFloat(getComputedStyle(e).fontSize) * Math.max(0.25, (cw - 1) / sw) * 0.985;
      fs = Math.max(18, fs);
      e.style.fontSize = fs + 'px';
      if (e.scrollWidth > cw + 2 && fs > 18) {
        fs = Math.max(18, fs * ((cw - 1) / e.scrollWidth) * 0.985);
        e.style.fontSize = fs + 'px';
      }
    }
  }
  if (prevTexts) cntEls.forEach((c, i) => { c.textContent = prevTexts[i]; });
}

function syncAllFills() {
  for (let k = 0; k < fills.length; k++) {
    fills[k].style.transform = 'scaleX(' + (k < cur ? 1 : k > cur ? 0 : Math.min(1, elapsed / DUR)) + ')';
  }
}

function go(n) {
  if (!cards.length) return;
  n = Math.max(0, Math.min(cards.length - 1, n));
  if (n === cur) return;
  if (cur >= 0) { cards[cur].classList.remove('on'); cards[cur].setAttribute('aria-hidden', 'true'); }
  sA = cur < 0 ? n : cur; sB = n; mixT0 = cur < 0 ? -1e9 : performance.now(); dirty = true;
  cur = n; elapsed = 0;
  cards[cur].classList.add('on'); cards[cur].removeAttribute('aria-hidden');
  stage.classList.toggle('lt', !!META[cur].lt);
  folio.textContent = pad(cur + 1) + ' / ' + pad(cards.length);
  countUp(cards[cur]);
  syncAllFills();
  ensureTick();
  updateSoundChord(cur);
  schedulePrewarm();
  if (APP_MODE !== 'desktop' && !location.hash.includes('d=')) {
    history.replaceState(null, '', location.pathname + location.search + '#' + (n + 1));
  }
}

let liveBakeTimer = 0;
function scheduleIdleLiveBake() {
  if (liveAudioUrl || liveAudioBakePromise || liveBakeTimer) return;
  if (typeof requestIdleCallback === 'function') {
    liveBakeTimer = requestIdleCallback(() => { liveBakeTimer = 0; prebakeLiveSoundtrack(); }, { timeout: 1400 });
  } else {
    liveBakeTimer = setTimeout(() => { liveBakeTimer = 0; prebakeLiveSoundtrack(); }, 800);
  }
}

function renderStory() {
  if (!DATA || !DATA.sourceStatus || !DATA.sourceStatus.dataFound) {
    stage.hidden = true;
    emptyWrap.hidden = false;
    document.getElementById('empty-title').textContent = 'No Antigravity activity found';
    document.getElementById('empty-desc').textContent = 'Checked ~/.gemini/antigravity. Choose your Antigravity data folder to generate your Wrapped.';
    return;
  }

  emptyWrap.hidden = true;
  stage.hidden = false;
  document.getElementById('mark').innerHTML = spark(26) + 'antigravity wrapped · ' + esc(DATA.year);

  META = buildCardsMeta(DATA);
  deck.innerHTML = META.map((c, k) =>
    '<section class="card ' + (c.cls || '') + '" style="--fb:' + c.fb + ';--fs:' + (c.fs || 'none') + '" aria-roledescription="slide" aria-label="' + (k + 1) + ' of ' + META.length + '" aria-hidden="true">' + c.html + '</section>'
  ).join('');
  cards = [...deck.children];
  barsEl.innerHTML = cards.map(() => '<i><b></b></i>').join('');
  fills = [...barsEl.querySelectorAll('b')];
  const hashNum = /^#([1-9])$/.test(location.hash) ? parseInt(location.hash.slice(1), 10) : 1;
  const targetIdx = cur >= 0 ? Math.min(cur, cards.length - 1) : (hashNum - 1);
  cur = -1;
  fit();
  fitText();
  go(targetIdx);
  scheduleIdleLiveBake();
}

let forceMobileView = false;
let storyExporting = false, tickRaf = 0;
function updateViewButton() {
  const bv = document.getElementById('btn-view');
  if (!bv) return;
  bv.setAttribute('aria-pressed', String(forceMobileView));
  const label = bv.querySelector('span');
  if (label) label.textContent = forceMobileView ? 'Full view' : 'Mobile view';
}

function fit() {
  sizeBgSilk();
  const isPortraitOrSmall = innerWidth < 768 || innerHeight > innerWidth * 1.15;
  const isDesktopWide = !isPortraitOrSmall && !SHOT && !forceMobileView;
  const phone = innerWidth < 700;
  const wasWide = html.classList.contains('desktop-wide');
  html.classList.toggle('phone', phone);
  html.classList.toggle('desktop-wide', isDesktopWide);
  updateViewButton();

  if (isDesktopWide) {
    stage.style.top = '';
    stage.style.transform = '';
    const w = Math.max(2, Math.min(440, Math.round(innerWidth * 0.40)));
    const h = Math.max(2, Math.round(w * innerHeight / Math.max(1, innerWidth)));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; dirty = true; }
    ensureTick();
    fitText();
    return;
  }

  if (SHOT) {
    const s = Math.min(innerWidth / 1080, innerHeight / 1920);
    stage.style.top = '';
    stage.style.transform = 'translate(-50%,-50%) scale(' + Math.max(0.15, s) + ')';
    const w = Math.max(2, Math.min(360, Math.round(1080 * s * 0.72)));
    if (cv.width !== w || cv.height !== Math.round(w * 16 / 9)) { cv.width = w; cv.height = Math.round(w * 16 / 9); dirty = true; }
    ensureTick();
    if (wasWide !== isDesktopWide) fitText();
    return;
  }

  // Reserve clear top/bottom margins for < Back pill and floating dock in mobile & 9:16 preview views
  const topGap = APP_MODE === 'demo' ? (phone ? 58 : 64) : (phone ? 18 : 28);
  const botGap = phone ? 70 : 82;
  const sideGap = phone ? 14 : 48;
  const availW = Math.max(220, innerWidth - sideGap * 2);
  const availH = Math.max(320, innerHeight - topGap - botGap);
  const s = Math.min(availW / 1080, availH / 1920);
  stage.style.top = Math.round(topGap + availH / 2) + 'px';
  stage.style.transform = 'translate(-50%,-50%) scale(' + Math.max(0.15, s) + ')';
  const w = Math.max(2, Math.min(360, Math.round(1080 * s * 0.72)));
  if (cv.width !== w || cv.height !== Math.round(w * 16 / 9)) { cv.width = w; cv.height = Math.round(w * 16 / 9); dirty = true; }
  ensureTick();
  if (wasWide !== isDesktopWide) fitText();
}

function ensureTick() {
  if (!tickRaf && !document.hidden) {
    last = performance.now();
    tickRaf = requestAnimationFrame(tick);
  }
}

function tick(now) {
  tickRaf = 0;
  if (document.hidden) return;
  const dt = Math.min(100, now - last); last = now;
  const quizBlocking = cards[cur] && cards[cur].classList.contains('quiz-locked');
  if (!paused && !held && !quizBlocking && !storyExporting && cards.length) {
    elapsed += dt;
    if (elapsed >= DUR) {
      if (cur < cards.length - 1) go(cur + 1);
      else elapsed = DUR;
    }
    if (fills[cur]) fills[cur].style.transform = 'scaleX(' + Math.min(1, elapsed / DUR) + ')';
  }
  const showingOverlay = (loadingWrap && !loadingWrap.hidden) || (emptyWrap && !emptyWrap.hidden);
  if (!storyExporting) {
    drawBgSilk(now, dirty);
    drawGl(now);
  }
  const mixActive = !RM && (now - mixT0) < 1150;
  if (showingOverlay || (!paused && !storyExporting) || mixActive || dirty) {
    tickRaf = requestAnimationFrame(tick);
  }
}

// Draw borders, vector SVGs, and typography onto a 2D canvas context with optional node filter
function paintDomElementsOnto(x, o, s, card, filterFn = null) {
  const X = r => (r.left - o.left) / s, Yy = r => (r.top - o.top) / s;
  const applyCanvasFont = (cs) => {
    x.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
  };
  const rg = document.createRange();
  for (const root of [document.getElementById('mark'), document.getElementById('site'), card]) {
    if (!root) continue;
    for (const e of root.querySelectorAll('*')) {
      if (e.closest('svg,.quiz-wrap,.theme-bar,.sum-actions') || getComputedStyle(e).display === 'none') continue;
      if (filterFn && !filterFn(e, root, 'border')) continue;
      const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      for (const [side, y] of [['Top', Yy(r)], ['Bottom', (r.bottom - o.top) / s - 1]]) {
        const bw = parseFloat(cs['border' + side + 'Width']);
        if (bw) { x.fillStyle = cs['border' + side + 'Color']; x.fillRect(X(r), y, r.width / s, bw); }
      }
    }
    for (const svg of root.querySelectorAll('svg')) {
      if (svg.closest('.quiz-wrap,.theme-bar,.sum-actions') || getComputedStyle(svg).display === 'none') continue;
      if (filterFn && !filterFn(svg, root, 'svg')) continue;
      const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = r.width / s / vb.width;
      x.save(); x.translate(X(r), Yy(r)); x.scale(k, k); x.translate(-vb.x, -vb.y);
      for (const e of svg.querySelectorAll('rect,line,circle,path,text')) {
        const cs = getComputedStyle(e), a = n => +e.getAttribute(n);
        x.strokeStyle = /current/i.test(cs.stroke) ? cs.color : cs.stroke;
        x.lineWidth = parseFloat(cs.strokeWidth); x.lineCap = cs.strokeLinecap;
        if (e.tagName === 'text') {
          applyCanvasFont(cs); x.fillStyle = cs.fill; x.textBaseline = 'middle';
          x.textAlign = { start: 'left', middle: 'center', end: 'right' }[cs.textAnchor] || 'left';
          x.fillText(e.textContent, a('x'), a('y'));
        } else if (e.tagName === 'rect') {
          const rw = a('width'), rh = a('height'), rx = Math.min(a('rx') || 0, rw / 2, rh / 2);
          x.beginPath();
          if (typeof x.roundRect === 'function') x.roundRect(a('x'), a('y'), rw, rh, rx);
          else x.rect(a('x'), a('y'), rw, rh);
          if (cs.fill && cs.fill !== 'none') { x.fillStyle = /current/i.test(cs.fill) ? cs.color : cs.fill; x.fill(); }
          if (x.lineWidth && cs.stroke && cs.stroke !== 'none') x.stroke();
        } else if (e.tagName === 'path') {
          if (cs.fill && cs.fill !== 'none') { x.fillStyle = /current/i.test(cs.fill) ? cs.color : cs.fill; x.fill(new Path2D(e.getAttribute('d'))); }
          if (x.lineWidth && cs.stroke && cs.stroke !== 'none') x.stroke(new Path2D(e.getAttribute('d')));
        } else {
          x.beginPath();
          e.tagName === 'line' ? (x.moveTo(a('x1'), a('y1')), x.lineTo(a('x2'), a('y2'))) : x.arc(a('cx'), a('cy'), a('r'), 0, Math.PI * 2);
          if (cs.fill && cs.fill !== 'none') { x.fillStyle = /current/i.test(cs.fill) ? cs.color : cs.fill; x.fill(); }
          if (x.lineWidth && cs.stroke && cs.stroke !== 'none') x.stroke();
        }
      }
      x.restore();
    }
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) {
      const p = n.parentElement; if (p.closest('svg,.sr,.quiz-wrap,.theme-bar,.sum-actions') || getComputedStyle(p).display === 'none' || p.closest('.dial-wide')) continue;
      if (filterFn && !filterFn(p, root, 'text')) continue;
      const cs = getComputedStyle(p); applyCanvasFont(cs); x.fillStyle = cs.color;
      const asc = x.measureText('H').fontBoundingBoxAscent, t = n.data;
      for (let i = 0; i < t.length; i++) {
        if (!t[i].trim()) continue;
        rg.setStart(n, i); rg.setEnd(n, i + 1);
        const r = rg.getBoundingClientRect();
        if (r.width) x.fillText(t[i], X(r), Yy(r) + asc);
      }
    }
  }
}

function freezeStageForPortraitCapture() {
  const wasDesktopWide = html.classList.contains('desktop-wide');
  let freeze = null;
  stage.classList.add('exporting-png');
  if (wasDesktopWide) {
    // Freeze the current shader canvas over the viewport so temporarily collapsing to 1080x1920 doesn't visibly snap
    freeze = document.createElement('canvas');
    freeze.width = cv.width; freeze.height = cv.height;
    freeze.style.cssText = 'position:fixed;inset:0;width:100vw;height:100dvh;z-index:25;pointer-events:none;background:#080a0f;';
    try { freeze.getContext('2d').drawImage(cv, 0, 0); } catch {}
    document.body.appendChild(freeze);
    html.classList.remove('desktop-wide');
    stage.style.transform = 'translate(-50%,-50%) scale(1)';
  }
  return () => {
    stage.classList.remove('exporting-png');
    if (wasDesktopWide) fit();
    if (freeze && freeze.parentNode) freeze.remove();
  };
}

async function renderCardPngCanvas() {
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch {}
  }
  if (!gl) return drawWrappedCardToCanvas(DATA, cur, redactNames);
  const card = cards[cur];
  if (!card) return null;
  const wasQuizLocked = card.classList.contains('quiz-locked');
  if (wasQuizLocked) card.classList.remove('quiz-locked');
  const restore = freezeStageForPortraitCapture();
  try {
    fitText();
    const o = stage.getBoundingClientRect(), s = o.width / 1080;
    card.getAnimations({ subtree: true }).forEach(a => { try { a.finish(); } catch {} });
    card.querySelectorAll('.cnt').forEach(c => { c.textContent = F[c.dataset.f](+c.dataset.v); });
    const out = document.createElement('canvas'); out.width = 1080; out.height = 1920;
    const x = out.getContext('2d'), w0 = cv.width, h0 = cv.height;
    cv.width = 1080; cv.height = 1920; sA = sB = cur; paint(performance.now(), 1); x.drawImage(cv, 0, 0);
    cv.width = w0; cv.height = h0; dirty = true;
    paintDomElementsOnto(x, o, s, card);
    x.scale(1.5, 1.5); x.fillStyle = x.createPattern(grainTile, 'repeat'); x.fillRect(0, 0, 720, 1280);
    return out;
  } finally {
    if (wasQuizLocked && card) card.classList.add('quiz-locked');
    restore();
  }
}

// Capture tightly cropped stagger-animated layers, rotating emblem, and live counters per slide
async function captureAnimatedSlideSpecs(targetW = 1080, targetH = 1920) {
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch {}
  }
  if (!cards.length) return [];
  const prevCur = cur;
  const prevLocked = cards.map(c => c.classList.contains('quiz-locked'));
  const restore = freezeStageForPortraitCapture();
  const slides = [];
  const scaleFactor = targetW / 1080;
  const measureCtx = document.createElement('canvas').getContext('2d');

  const getBucket = (el, root, card) => {
    if (root !== card) return 0;
    const inEl = el.closest('.in');
    if (!inEl || !card.contains(inEl)) return 0;
    const d = parseInt(inEl.style.getPropertyValue('--d') || '0', 10) || 0;
    return Math.max(0, Math.min(4, d));
  };

  const renderTightCropLayer = (card, o, s, filterFn) => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const X = r => (r.left - o.left) / s, Yy = r => (r.top - o.top) / s;
    const expandRect = (r, padPx = 30) => {
      if (!r || (!r.width && !r.height)) return;
      minX = Math.min(minX, X(r) - padPx);
      minY = Math.min(minY, Yy(r) - padPx);
      maxX = Math.max(maxX, X(r) + r.width / s + padPx);
      maxY = Math.max(maxY, Yy(r) + r.height / s + padPx);
    };
    for (const root of [document.getElementById('mark'), document.getElementById('site'), card]) {
      if (!root) continue;
      for (const e of root.querySelectorAll('*')) {
        if (e.closest('svg,.quiz-wrap,.theme-bar,.sum-actions') || getComputedStyle(e).display === 'none') continue;
        if (!filterFn(e, root, 'border')) continue;
        const cs = getComputedStyle(e);
        if (parseFloat(cs.borderTopWidth) || parseFloat(cs.borderBottomWidth)) expandRect(e.getBoundingClientRect(), 8);
      }
      for (const svg of root.querySelectorAll('svg')) {
        if (svg.closest('.quiz-wrap,.theme-bar,.sum-actions') || getComputedStyle(svg).display === 'none') continue;
        if (filterFn(svg, root, 'svg')) expandRect(svg.getBoundingClientRect(), 16);
      }
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n; (n = tw.nextNode());) {
        const p = n.parentElement;
        if (p.closest('svg,.sr,.quiz-wrap,.theme-bar,.sum-actions') || getComputedStyle(p).display === 'none' || p.closest('.dial-wide')) continue;
        if (n.data.trim() && filterFn(p, root, 'text')) expandRect(p.getBoundingClientRect(), 34);
      }
    }
    if (!Number.isFinite(minX)) return null;
    const x0 = Math.max(0, Math.floor(minX * scaleFactor));
    const y0 = Math.max(0, Math.floor(minY * scaleFactor));
    const x1 = Math.min(targetW, Math.ceil(maxX * scaleFactor));
    const y1 = Math.min(targetH, Math.ceil(maxY * scaleFactor));
    const bw = x1 - x0, bh = y1 - y0;
    if (bw <= 0 || bh <= 0) return null;

    const cnv = document.createElement('canvas');
    cnv.width = bw; cnv.height = bh;
    const cx = cnv.getContext('2d');
    cx.translate(-x0, -y0);
    if (scaleFactor !== 1) cx.scale(scaleFactor, scaleFactor);
    paintDomElementsOnto(cx, o, s, card, filterFn);
    return { canvas: cnv, x: x0, y: y0, w: bw, h: bh };
  };

  try {
    for (let idx = 0; idx < cards.length; idx++) {
      const card = cards[idx];
      cards.forEach((node, k) => node.classList.toggle('on', k === idx));
      stage.classList.toggle('lt', Boolean(META[idx] && META[idx].lt));
      card.classList.remove('quiz-locked');
      fitText();
      card.getAnimations({ subtree: true }).forEach(a => { try { a.finish(); } catch {} });
      card.querySelectorAll('.cnt').forEach(el => { el.textContent = F[el.dataset.f](+el.dataset.v); });
      void card.offsetHeight;
      await new Promise(r => requestAnimationFrame(r));
      const o = stage.getBoundingClientRect(), s = o.width / 1080;

      // Capture animated numeric counters (plus inline .c3-unit suffix so "billion" hugs the counting digit cleanly)
      const counters = [];
      for (const el of card.querySelectorAll('.cnt')) {
        if (getComputedStyle(el).display === 'none') continue;
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const cs = getComputedStyle(el);
        const fontStr = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        measureCtx.font = fontStr;
        const asc = measureCtx.measureText('H').fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.78;
        const inRows = Boolean(el.closest('.rows'));
        const nextSibling = el.parentElement?.classList.contains('c3-num') ? el.parentElement.nextElementSibling : null;
        let unitInfo = null;
        if (nextSibling && nextSibling.classList.contains('c3-unit')) {
          const ucs = getComputedStyle(nextSibling);
          unitInfo = {
            text: nextSibling.textContent,
            font: ucs.fontStyle + ' ' + ucs.fontWeight + ' ' + ucs.fontSize + ' ' + ucs.fontFamily,
            color: ucs.color,
          };
        }
        counters.push({
          x: (r.left - o.left) / s,
          rightX: (r.right - o.left) / s,
          y: (r.top - o.top) / s + asc,
          inRows,
          font: fontStr,
          color: cs.color,
          v: +el.dataset.v,
          f: el.dataset.f,
          bucket: getBucket(el, card, card),
          unitInfo,
        });
      }

      // Capture spinning aura emblem separately if visible on this slide
      const spinLayer = renderTightCropLayer(card, o, s, (el, root, kind) => (
        root === card && kind === 'svg' && el.classList.contains('aura-emblem')
      ));

      // Capture compact stagger buckets 0..4 (excluding .cnt counters, attached .c3-unit, & .aura-emblem)
      const layers = [];
      for (let b = 0; b <= 4; b++) {
        const layer = renderTightCropLayer(card, o, s, (el, root, kind) => {
          if (root === card && kind === 'svg' && el.classList.contains('aura-emblem')) return false;
          if (kind === 'text' && (el.closest('.cnt') || el.closest('.c3-unit'))) return false;
          return getBucket(el, root, card) === b;
        });
        if (layer) layers.push({ bucket: b, ...layer });
      }

      slides.push({ layers, spinLayer, counters, isLight: Boolean(META[idx] && META[idx].lt) });
    }
    return slides;
  } finally {
    cards.forEach((c, k) => {
      c.classList.toggle('on', k === prevCur);
      if (prevLocked[k]) c.classList.add('quiz-locked');
    });
    stage.classList.toggle('lt', Boolean(META[prevCur] && META[prevCur].lt));
    restore();
    fitText();
  }
}

function canvasToPngFile(canvas, fileName) {
  const dataUrl = canvas.toDataURL('image/png');
  const b64 = dataUrl.slice('data:image/png;base64,'.length);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], fileName, { type: 'image/png' });
}

let prewarmedShare = null;
let prewarmTimer = null;
function schedulePrewarm() {
  // Only pre-warm Share File on browsers with Web Share API, and wait until after card entrance animations settle cleanly
  if (APP_MODE === 'desktop' || !DATA || !cards.length || typeof navigator.share !== 'function') return;
  if (prewarmTimer) clearTimeout(prewarmTimer);
  const targetIdx = cur;
  const targetRedact = redactNames;
  prewarmTimer = setTimeout(() => {
    const run = async () => {
      if (cur !== targetIdx || redactNames !== targetRedact || !DATA || elapsed < 2200) return;
      try {
        const canvas = await renderCardPngCanvas();
        if (!canvas || cur !== targetIdx || redactNames !== targetRedact) return;
        const fileName = 'antigravity-wrapped-' + DATA.year + '-' + pad(targetIdx + 1) + '.png';
        prewarmedShare = { key: targetIdx + ':' + targetRedact, file: canvasToPngFile(canvas, fileName) };
      } catch {}
    };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 1200 });
    else run();
  }, 2400);
}

document.querySelector('.nav.prev')?.addEventListener('pointerdown', () => { downAt = performance.now(); held = true; });
document.querySelector('.nav.next')?.addEventListener('pointerdown', () => { downAt = performance.now(); held = true; });
addEventListener('pointerup', () => { held = false; });
document.querySelector('.nav.prev')?.addEventListener('click', () => { if (performance.now() - downAt < 450) go(cur - 1); });
document.querySelector('.nav.next')?.addEventListener('click', () => { if (performance.now() - downAt < 450) go(cur + 1); });

async function exportSingleCardPng(preferPrewarmed = false) {
  if (!DATA || !cards[cur]) return;
  const key = cur + ':' + redactNames + ':' + summaryTheme;
  const fileName = 'antigravity-wrapped-' + DATA.year + '-' + pad(cur + 1) + '.png';

  // Use pre-warmed PNG File immediately inside click handler so HTTPS OS share preserves user gesture
  if (preferPrewarmed && APP_MODE !== 'desktop' && window.isSecureContext && prewarmedShare && prewarmedShare.key === key && navigator.share) {
    const f = prewarmedShare.file;
    try {
      if (!navigator.canShare || navigator.canShare({ files: [f] })) {
        await navigator.share({ files: [f], title: 'Antigravity Wrapped ' + DATA.year });
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }

  const out = await renderCardPngCanvas();
  if (!out) return;
  const dataUrl = out.toDataURL('image/png');
  if (APP_MODE === 'desktop' && window.antigravityWrapped?.savePng) {
    const res = await window.antigravityWrapped.savePng({ dataUrl, defaultFileName: fileName });
    if (res && res.saved) showToast('Saved ' + fileName);
    return;
  }

  const f = canvasToPngFile(out, fileName);
  prewarmedShare = { key, file: f };
  try {
    if (window.isSecureContext && navigator.share && (!navigator.canShare || navigator.canShare({ files: [f] }))) {
      await navigator.share({ files: [f], title: 'Antigravity Wrapped ' + DATA.year });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }

  // Open an in-page image modal so mobile browsers never try to save the webpage instead of the PNG screenshot
  const imgDlg = document.getElementById('img-dialog');
  const imgEl = document.getElementById('img-save-el');
  const dlEl = document.getElementById('img-save-dl');
  if (imgDlg && imgEl && dlEl) {
    imgEl.src = dataUrl;
    dlEl.href = dataUrl;
    dlEl.download = fileName;
    paused = true;
    imgDlg.showModal();
    return;
  }

  const a = document.createElement('a'); a.href = dataUrl; a.download = f.name; a.click();
  showToast('Saved ' + fileName);
}

let storyRecStopFn = null;
let storyVideoBlob = null;
let storyVideoUrl = null;
let storyVideoName = 'antigravity-wrapped-story.mp4';

function revokeStoryVideoUrl() {
  if (storyVideoUrl) {
    URL.revokeObjectURL(storyVideoUrl);
    storyVideoUrl = null;
  }
  storyVideoBlob = null;
}

function stopActiveStoryRecorder() {
  if (typeof storyRecStopFn === 'function') {
    const stop = storyRecStopFn;
    storyRecStopFn = null;
    stop(true);
  }
}

function openShareDialog(startStoryDirect = false) {
  if (!DATA || !cards.length) return;
  const dlg = document.getElementById('share-dialog');
  if (!dlg) return;
  setPausedState(true);
  const cardSub = document.getElementById('share-card-sub');
  const storySub = document.getElementById('share-story-sub');
  if (cardSub) cardSub.textContent = 'Save or share slide ' + pad(cur + 1) + ' as a 1080 × 1920 image';
  if (storySub) storySub.textContent = 'All ' + cards.length + ' slides · ' + Math.round(cards.length * 4) + 's 9:16 video to post to your story';
  const chooser = document.getElementById('share-chooser');
  const exportView = document.getElementById('story-export-view');
  if (chooser) chooser.hidden = Boolean(startStoryDirect);
  if (exportView) exportView.hidden = !startStoryDirect;
  if (!dlg.open) dlg.showModal();
  if (startStoryDirect) startStorySlideshowExport();
}

function pickStoryRecorderSpec(withAudio) {
  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  const candidates = withAudio
    ? (isSafari
        ? [
            { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
            { mime: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
            { mime: 'video/mp4', ext: 'mp4' },
            { mime: 'video/webm', ext: 'webm' },
          ]
        : [
            { mime: 'video/mp4;codecs=avc1.4d002a,mp4a.40.2', ext: 'mp4' },
            { mime: 'video/mp4;codecs=avc1.42001f,mp4a.40.2', ext: 'mp4' },
            { mime: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
            { mime: 'video/mp4', ext: 'mp4' },
            { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
            { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
            { mime: 'video/webm', ext: 'webm' },
          ])
    : (isSafari
        ? [
            { mime: 'video/mp4', ext: 'mp4' },
            { mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
            { mime: 'video/webm', ext: 'webm' },
          ]
        : [
            { mime: 'video/mp4;codecs=avc1.4d002a', ext: 'mp4' },
            { mime: 'video/mp4;codecs=avc1.42001f', ext: 'mp4' },
            { mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
            { mime: 'video/mp4', ext: 'mp4' },
            { mime: 'video/webm;codecs=vp9', ext: 'webm' },
            { mime: 'video/webm;codecs=vp8', ext: 'webm' },
            { mime: 'video/webm', ext: 'webm' },
          ]);
  if (typeof MediaRecorder === 'undefined') return null;
  for (const item of candidates) {
    if (typeof MediaRecorder.isTypeSupported !== 'function' || MediaRecorder.isTypeSupported(item.mime)) {
      return item;
    }
  }
  return { mime: '', ext: 'webm' };
}

function drawRoundedBar(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fill();
}

async function pickWebCodecsVideoConfig(width, height, bitrate) {
  if (typeof VideoEncoder !== 'function' || typeof VideoFrame !== 'function' || typeof Mp4Muxer !== 'object' || !Mp4Muxer?.Muxer) {
    return null;
  }
  for (const codec of ['avc1.4d002a', 'avc1.42001f', 'avc1.640028', 'avc1.42E01E']) {
    try {
      const cfg = { codec, width, height, bitrate, framerate: 30 };
      const res = await VideoEncoder.isConfigSupported(cfg);
      if (res && res.supported) return res.config || cfg;
    } catch {}
  }
  return null;
}

async function fetchPreencodedStoryAudio() {
  for (const url of ['./assets/story-audio.json', '/assets/story-audio.json']) {
    try {
      const resp = await fetch(url, { cache: 'default' });
      if (!resp.ok) continue;
      const data = await resp.json();
      if (data && Array.isArray(data.frames) && data.frames.length > 0 && data.descriptionB64) {
        return data;
      }
    } catch {}
  }
  return null;
}

function b64StdToBytes(str) {
  const bin = atob(str);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
async function renderOfflineAacBuffer(slideCount, slideMs) {
  const OffCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (typeof AudioEncoder !== 'function' || typeof AudioData !== 'function' || !OffCtx) return null;
  for (const sampleRate of [48000, 44100]) {
    try {
      const aSupp = await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', numberOfChannels: 2, sampleRate, bitrate: 128_000 });
      if (!aSupp || !aSupp.supported) continue;
      const totalSec = (slideCount * slideMs) / 1000;
      const offCtx = new OffCtx(2, Math.ceil(totalSec * sampleRate), sampleRate);
      scheduleStorySoundGraph(offCtx, offCtx.destination, slideCount, slideMs, true);
      const buffer = await offCtx.startRendering();
      return { buffer, sampleRate };
    } catch {}
  }
  return null;
}

async function startStorySlideshowExport(forceVideoOnly = false) {
  if (!DATA || !cards.length) return;
  stopActiveStoryRecorder();
  revokeStoryVideoUrl();

  const chooser = document.getElementById('share-chooser');
  const exportView = document.getElementById('story-export-view');
  const previewCanvas = document.getElementById('story-preview-canvas');
  const videoEl = document.getElementById('story-video-el');
  const progFill = document.getElementById('story-prog-fill');
  const statusEl = document.getElementById('story-status');
  const actionsLive = document.getElementById('story-actions-live');
  const actionsDone = document.getElementById('story-actions-done');
  const dlLink = document.getElementById('btn-story-dl');
  const nativeBtn = document.getElementById('btn-story-native-share');

  if (!exportView || !previewCanvas) return;
  const isTouchMobile = innerWidth <= 768 || navigator.maxTouchPoints > 1;
  const recW = isTouchMobile ? 720 : 1080;
  const recH = isTouchMobile ? 1280 : 1920;
  const scaleFactor = recW / 1080;
  previewCanvas.width = recW;
  previewCanvas.height = recH;

  if (chooser) chooser.hidden = true;
  exportView.hidden = false;
  previewCanvas.hidden = false;
  if (videoEl) { videoEl.pause(); videoEl.removeAttribute('src'); videoEl.hidden = true; }
  if (actionsLive) actionsLive.hidden = false;
  if (actionsDone) actionsDone.hidden = true;
  if (progFill) progFill.style.width = '0%';
  if (statusEl) statusEl.textContent = 'Preparing ' + cards.length + ' story slides…';

  let slides = [];
  let canceled = false;
  let rafId = 0;
  let audioCleanup = null;
  let recorder = null;
  const origW = cv.width, origH = cv.height, origSA = sA, origSB = sB;

  const finishCleanup = () => {
    storyExporting = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (audioCleanup) { audioCleanup(); audioCleanup = null; }
    if (gl) { cv.width = origW; cv.height = origH; sA = origSA; sB = origSB; dirty = true; }
  };

  storyRecStopFn = (isCancel) => {
    canceled = Boolean(isCancel);
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (recorder && recorder.state !== 'inactive') {
      try { recorder.stop(); } catch {}
    } else {
      finishCleanup();
    }
  };

  const FPS = 30;
  const SLIDE_MS = 4000;
  const TRANS_MS = 560;
  const EXIT_MS = 260;
  const wantSound = !forceVideoOnly && Boolean(document.getElementById('chk-story-sound')?.checked);

  // Unlock a fallback AudioContext synchronously inside the user tap BEFORE any await (needed for iOS Safari MediaRecorder fallback)
  let unlockedMediaAudioCtx = null;
  if (wantSound) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx && typeof MediaStreamAudioDestinationNode !== 'undefined') {
      try {
        unlockedMediaAudioCtx = new Ctx();
        if (unlockedMediaAudioCtx.state === 'suspended') unlockedMediaAudioCtx.resume().catch(() => {});
        const sil = unlockedMediaAudioCtx.createBuffer(1, 1, unlockedMediaAudioCtx.sampleRate);
        const sSrc = unlockedMediaAudioCtx.createBufferSource();
        sSrc.buffer = sil;
        sSrc.connect(unlockedMediaAudioCtx.destination);
        sSrc.start(0);
      } catch {
        try { unlockedMediaAudioCtx?.close?.(); } catch {}
        unlockedMediaAudioCtx = null;
      }
    }
  }

  try {
    slides = await captureAnimatedSlideSpecs(recW, recH);
  } catch (err) {
    try { unlockedMediaAudioCtx?.close?.(); } catch {}
    finishCleanup();
    if (statusEl) statusEl.textContent = 'Could not capture slides: ' + (err?.message || err);
    return;
  }
  if (canceled || !slides.length) {
    try { unlockedMediaAudioCtx?.close?.(); } catch {}
    finishCleanup();
    return;
  }

  const TOTAL_MS = slides.length * SLIDE_MS;
  const TOTAL_FRAMES = Math.round((TOTAL_MS / 1000) * FPS);
  const rCtx = previewCanvas.getContext('2d');

  const finalizeVideoBlob = (blob, cleanMime, isWebm, usedAudio) => {
    storyVideoBlob = blob;
    storyVideoUrl = URL.createObjectURL(storyVideoBlob);
    storyVideoName = 'antigravity-wrapped-' + (DATA.year || '2026') + '-story.' + (isWebm ? 'webm' : 'mp4');

    previewCanvas.hidden = true;
    if (videoEl) {
      videoEl.src = storyVideoUrl;
      videoEl.hidden = false;
      videoEl.play().catch(() => {});
    }
    if (dlLink) {
      dlLink.href = storyVideoUrl;
      dlLink.download = storyVideoName;
    }
    if (nativeBtn) {
      let canNativeShare = false;
      try {
        const testFile = new File([storyVideoBlob], storyVideoName, { type: cleanMime });
        canNativeShare = Boolean(window.isSecureContext && navigator.share && (!navigator.canShare || navigator.canShare({ files: [testFile] })));
      } catch {}
      nativeBtn.hidden = !canNativeShare;
      if (dlLink) dlLink.className = canNativeShare ? 'share-like' : 'img-save-link';
    }
    if (progFill) progFill.style.width = '100%';
    if (actionsLive) actionsLive.hidden = true;
    if (actionsDone) actionsDone.hidden = false;
    const mb = (storyVideoBlob.size / (1024 * 1024)).toFixed(1);
    if (statusEl) statusEl.textContent = 'Ready · ' + Math.round(TOTAL_MS / 1000) + 's ' + (isWebm ? 'WebM' : 'MP4') + (usedAudio ? ' + audio' : (wantSound ? ' (no audio)' : '')) + ' · ' + mb + ' MB';
  };

  storyExporting = true;
  if (gl) { cv.width = isTouchMobile ? 360 : 540; cv.height = isTouchMobile ? 640 : 960; }
  const shaderT0 = performance.now();

  const drawSlideAnimated = (sIdx, localMs) => {
    const specSlide = slides[sIdx];
    const hasExit = sIdx < slides.length - 1 && localMs > SLIDE_MS - EXIT_MS;
    const exitU = hasExit ? Math.min(1, (localMs - (SLIDE_MS - EXIT_MS)) / EXIT_MS) : 0;
    const slideAlpha = 1 - exitU * exitU;
    const exitLiftY = -14 * exitU * scaleFactor;

    const bucketMotion = (b) => {
      const p = Math.max(0, Math.min(1, (localMs - b * 110) / 560));
      const ease = 1 - Math.pow(1 - p, 3);
      return {
        alpha: slideAlpha * ease,
        dy: (1 - ease) * 24 * scaleFactor + exitLiftY,
      };
    };

    if (specSlide.spinLayer) {
      const sl = specSlide.spinLayer;
      const m0 = bucketMotion(0);
      if (m0.alpha > 0.01) {
        const ang = (localMs / 42000) * Math.PI * 2;
        const cx = sl.x + sl.w / 2, cy = sl.y + sl.h / 2 + m0.dy;
        rCtx.save();
        rCtx.globalAlpha = m0.alpha;
        rCtx.translate(cx, cy);
        rCtx.rotate(ang);
        rCtx.drawImage(sl.canvas, -sl.w / 2, -sl.h / 2);
        rCtx.restore();
      }
    }

    for (const layer of specSlide.layers) {
      const bm = bucketMotion(layer.bucket);
      if (bm.alpha <= 0.01) continue;
      rCtx.save();
      rCtx.globalAlpha = bm.alpha;
      rCtx.drawImage(layer.canvas, layer.x, layer.y + bm.dy);
      rCtx.restore();
    }

    if (specSlide.counters.length) {
      rCtx.save();
      if (scaleFactor !== 1) rCtx.scale(scaleFactor, scaleFactor);
      rCtx.textBaseline = 'alphabetic';
      for (const cnt of specSlide.counters) {
        const bm = bucketMotion(cnt.bucket);
        if (bm.alpha <= 0.01) continue;
        const cp = Math.max(0, Math.min(1, (localMs - (cnt.bucket * 110 + 260)) / 1550));
        const ce = 1 - Math.pow(1 - cp, 3);
        const txt = formatCounterAt(cnt.v, cnt.f, ce);
        rCtx.globalAlpha = bm.alpha;
        rCtx.font = cnt.font;
        rCtx.fillStyle = cnt.color;
        rCtx.textAlign = cnt.inRows ? 'right' : 'left';
        rCtx.fillText(txt, cnt.inRows ? cnt.rightX : cnt.x, cnt.y + bm.dy / scaleFactor);
        if (cnt.unitInfo) {
          const numW = rCtx.measureText(txt).width;
          rCtx.font = cnt.unitInfo.font;
          rCtx.fillStyle = cnt.unitInfo.color;
          rCtx.textAlign = 'left';
          rCtx.fillText(cnt.unitInfo.text, cnt.x + numW + 14, cnt.y + bm.dy / scaleFactor);
        }
      }
      rCtx.restore();
    }
  };

  const drawComposedFrame = (elapsedMs, labelVerb = 'Recording') => {
    const tMs = Math.max(0, Math.min(TOTAL_MS, elapsedMs));
    const idx = Math.min(slides.length - 1, Math.floor(tMs / SLIDE_MS));
    const localMs = tMs - idx * SLIDE_MS;
    const u = idx === 0 ? 1 : Math.min(1, localMs / TRANS_MS);
    const tr = u * u * (3 - 2 * u);

    if (gl) {
      sA = Math.max(0, idx - 1);
      sB = idx;
      paint(shaderT0 + tMs, tr);
      rCtx.imageSmoothingEnabled = true;
      rCtx.drawImage(cv, 0, 0, recW, recH);
    } else {
      rCtx.drawImage(drawWrappedCardToCanvas(DATA, idx, redactNames), 0, 0, recW, recH);
    }

    drawSlideAnimated(idx, localMs);

    // Animated 9:16 top story progress pills (adapts cleanly to light Slide 3 card!)
    const slideLight = Boolean(slides[idx].isLight);
    rCtx.save();
    if (scaleFactor !== 1) rCtx.scale(scaleFactor, scaleFactor);
    const gap = 8, marginX = 32, totalW = 1080 - marginX * 2;
    const barW = (totalW - gap * (slides.length - 1)) / slides.length;
    for (let k = 0; k < slides.length; k++) {
      const bx = marginX + k * (barW + gap);
      rCtx.fillStyle = slideLight ? 'rgba(15, 18, 26, 0.22)' : 'rgba(245, 248, 253, 0.24)';
      drawRoundedBar(rCtx, bx, 30, barW, 5, 2.5);
      const fillRatio = k < idx ? 1 : k > idx ? 0 : Math.min(1, localMs / SLIDE_MS);
      if (fillRatio > 0) {
        rCtx.fillStyle = slideLight
          ? (k === idx ? 'rgba(15, 18, 26, 0.94)' : 'rgba(15, 18, 26, 0.80)')
          : (k === idx ? 'rgba(245, 248, 253, 0.96)' : 'rgba(245, 248, 253, 0.85)');
        drawRoundedBar(rCtx, bx, 30, Math.max(5, barW * fillRatio), 5, 2.5);
      }
    }
    rCtx.restore();

    const pct = Math.min(99, Math.round((tMs / TOTAL_MS) * 100));
    const secLeft = Math.max(0, Math.ceil((TOTAL_MS - tMs) / 1000));
    if (progFill) progFill.style.width = pct + '%';
    if (statusEl) {
      statusEl.textContent = labelVerb === 'Encoding'
        ? 'Encoding slide ' + (idx + 1) + ' of ' + slides.length + ' · ' + pct + '%'
        : 'Recording slide ' + (idx + 1) + ' of ' + slides.length + ' · ' + secLeft + 's left';
    }
  };

async function gatherMuxerAudioChunks(slideCount, slideMs, totalMs) {
  const tryPreencodedAudio = async () => {
    if (APP_MODE !== 'demo') return null;
    const preAudio = await fetchPreencodedStoryAudio();
    if (preAudio?.frames?.length && preAudio.descriptionB64) {
      const descBytes = b64StdToBytes(preAudio.descriptionB64);
      const sampleRate = preAudio.sampleRate || 44100;
      const numberOfChannels = preAudio.numberOfChannels || 2;
      const chunks = [];
      let curUs = 0;
      const maxUs = totalMs * 1000;
      for (let fi = 0; fi < preAudio.frames.length && (curUs + preAudio.frames[fi][0]) <= maxUs + 5000; fi++) {
        const [durUs, frameB64] = preAudio.frames[fi];
        chunks.push({
          bytes: b64StdToBytes(frameB64),
          tsUs: curUs,
          durUs,
          meta: fi === 0 ? { decoderConfig: { codec: 'mp4a.40.2', sampleRate, numberOfChannels, description: descBytes } } : undefined,
        });
        curUs += durUs;
      }
      if (chunks.length > 0) return { sampleRate, numberOfChannels, chunks };
    }
    return null;
  };

  const tryWebCodecsAudio = async () => {
    try {
      const aacRes = await renderOfflineAacBuffer(slideCount, slideMs);
      if (aacRes?.buffer) {
        const chunks = [];
        let aErr = null;
        const aEnc = new AudioEncoder({
          output: (chunk, meta) => {
            const bytes = new Uint8Array(chunk.byteLength);
            chunk.copyTo(bytes);
            chunks.push({ bytes, tsUs: chunk.timestamp, durUs: chunk.duration || Math.round((1024 / aacRes.sampleRate) * 1e6), meta });
          },
          error: (e) => { aErr = e || new Error('AudioEncoder failed'); },
        });
        aEnc.configure({ codec: 'mp4a.40.2', numberOfChannels: 2, sampleRate: aacRes.sampleRate, bitrate: 128_000 });
        const ch0 = aacRes.buffer.getChannelData(0), ch1 = aacRes.buffer.getChannelData(1);
        const chunkFrames = 1024;
        for (let off = 0; off < aacRes.buffer.length; off += chunkFrames) {
          if (aErr) break;
          const nFrames = Math.min(chunkFrames, aacRes.buffer.length - off);
          const planar = new Float32Array(nFrames * 2);
          planar.set(ch0.subarray(off, off + nFrames), 0);
          planar.set(ch1.subarray(off, off + nFrames), nFrames);
          const ad = new AudioData({
            format: 'f32-planar',
            sampleRate: aacRes.sampleRate,
            numberOfFrames: nFrames,
            numberOfChannels: 2,
            timestamp: Math.round((off / aacRes.sampleRate) * 1_000_000),
            data: planar,
          });
          aEnc.encode(ad);
          ad.close();
        }
        await aEnc.flush();
        aEnc.close();
        const minExpectedChunks = Math.floor((totalMs / 1000) * 35);
        if (!aErr && chunks.length >= minExpectedChunks && chunks[0]?.meta?.decoderConfig?.description?.byteLength) {
          return { sampleRate: aacRes.sampleRate, numberOfChannels: 2, chunks };
        }
      }
    } catch {}
    return null;
  };

  // On web demo/mobile QR, prefer pre-verified 44.1kHz AAC asset first to bypass unreliable mobile WebKit AudioEncoder implementations
  if (APP_MODE === 'demo') {
    return (await tryPreencodedAudio()) || (await tryWebCodecsAudio());
  }
  return (await tryWebCodecsAudio()) || (await tryPreencodedAudio());
}

  // Primary path: WebCodecs constant-30fps H.264 MP4 with 1s IDR keyframes & interleaved AAC audio (Instagram/iOS-grade!)
  const wcVideoCfg = await pickWebCodecsVideoConfig(recW, recH, isTouchMobile ? 2_800_000 : 5_500_000);
  if (wcVideoCfg && !canceled) {
    let vEnc = null;
    try {
      const audioTrackData = wantSound ? await gatherMuxerAudioChunks(slides.length, SLIDE_MS, TOTAL_MS) : null;
      const hasWcAudio = Boolean(audioTrackData && audioTrackData.chunks.length);
      const muxer = new Mp4Muxer.Muxer({
        target: new Mp4Muxer.ArrayBufferTarget(),
        video: { codec: 'avc', width: recW, height: recH },
        audio: hasWcAudio ? { codec: 'aac', numberOfChannels: audioTrackData.numberOfChannels, sampleRate: audioTrackData.sampleRate } : undefined,
        fastStart: 'in-memory',
        firstTimestampBehavior: 'offset',
      });

      let encErr = null;
      vEnc = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (e) => { encErr = e || new Error('VideoEncoder failed'); },
      });
      vEnc.configure(wcVideoCfg);

      let audioIdx = 0;
      const audioChunks = hasWcAudio ? audioTrackData.chunks : [];
      for (let f = 0; f < TOTAL_FRAMES; f++) {
        if (canceled || encErr) break;
        const tMs = (f / FPS) * 1000;
        drawComposedFrame(tMs, 'Encoding');
        const tsUs = Math.round((f * 1_000_000) / FPS);
        const durUs = Math.round(1_000_000 / FPS);
        const vf = new VideoFrame(previewCanvas, { timestamp: tsUs, duration: durUs });
        vEnc.encode(vf, { keyFrame: f % FPS === 0 });
        vf.close();
        while (audioIdx < audioChunks.length && audioChunks[audioIdx].tsUs <= tsUs) {
          const ac = audioChunks[audioIdx++];
          muxer.addAudioChunkRaw(ac.bytes, 'key', ac.tsUs, ac.durUs, ac.meta);
        }
        if (vEnc.encodeQueueSize > 8 || f % 4 === 0) {
          await new Promise(r => setTimeout(r, 0));
        }
      }
      while (audioIdx < audioChunks.length) {
        const ac = audioChunks[audioIdx++];
        muxer.addAudioChunkRaw(ac.bytes, 'key', ac.tsUs, ac.durUs, ac.meta);
      }
      if (encErr) throw encErr;
      if (canceled) {
        try { vEnc.close(); } catch {}
        try { unlockedMediaAudioCtx?.close?.(); } catch {}
        finishCleanup();
        storyRecStopFn = null;
        return;
      }
      await vEnc.flush();
      vEnc.close();
      vEnc = null;
      muxer.finalize();
      try { unlockedMediaAudioCtx?.close?.(); } catch {}
      finishCleanup();
      storyRecStopFn = null;
      finalizeVideoBlob(new Blob([muxer.target.buffer], { type: 'video/mp4' }), 'video/mp4', false, hasWcAudio);
      return;
    } catch {
      try { if (vEnc) vEnc.close(); } catch {}
      // Fall cleanly through to MediaRecorder fallback below
    }
  }

  // Fallback path: DOM-attached MediaRecorder (for browsers without WebCodecs H.264)
  if (typeof MediaRecorder === 'undefined' || typeof previewCanvas.captureStream !== 'function') {
    try { unlockedMediaAudioCtx?.close?.(); } catch {}
    finishCleanup();
    storyRecStopFn = null;
    if (statusEl) statusEl.textContent = 'Video recording is not supported in this browser. Use "This card only (PNG)" instead.';
    return;
  }

  let audioSetup = wantSound ? buildOfflineStoryAudio(slides.length, SLIDE_MS, unlockedMediaAudioCtx) : null;
  if (audioSetup) audioCleanup = audioSetup.cleanup;
  else { try { unlockedMediaAudioCtx?.close?.(); } catch {} }

  const videoStream = previewCanvas.captureStream(30);
  const videoTrack = videoStream.getVideoTracks()[0] || null;
  const combinedStream = new MediaStream(videoStream.getVideoTracks());
  if (audioSetup?.audioTrack) combinedStream.addTrack(audioSetup.audioTrack);

  let usedAudio = Boolean(audioSetup?.audioTrack);
  let spec = pickStoryRecorderSpec(usedAudio);
  const createRec = (stream, s) => {
    const opts = { videoBitsPerSecond: isTouchMobile ? 2_600_000 : 5_500_000 };
    if (s && s.mime) opts.mimeType = s.mime;
    return new MediaRecorder(stream, opts);
  };

  try {
    recorder = createRec(combinedStream, spec);
  } catch {
    if (audioCleanup) { audioCleanup(); audioCleanup = null; }
    usedAudio = false;
    spec = pickStoryRecorderSpec(false);
    try {
      recorder = createRec(videoStream, spec);
    } catch (e2) {
      finishCleanup();
      storyRecStopFn = null;
      if (statusEl) statusEl.textContent = 'Could not start video encoder: ' + (e2?.message || e2);
      return;
    }
  }

  const chunks = [];
  let recorderErrored = false;
  recorder.onerror = () => {
    recorderErrored = true;
    finishCleanup();
    storyRecStopFn = null;
    if (!canceled && usedAudio && !forceVideoOnly) {
      if (statusEl) statusEl.textContent = 'Retrying video-only for mobile compatibility…';
      setTimeout(() => startStorySlideshowExport(true), 60);
    } else if (statusEl) {
      statusEl.textContent = 'Video encoder error on this browser. Try "This card only (PNG)".';
    }
  };
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };
  recorder.onstop = () => {
    finishCleanup();
    storyRecStopFn = null;
    if (canceled || recorderErrored) return;
    const rawMime = recorder.mimeType || spec?.mime || 'video/mp4';
    const isWebm = /webm/i.test(rawMime) && !/mp4/i.test(rawMime);
    const cleanMime = isWebm ? 'video/webm' : 'video/mp4';
    const rawBlob = new Blob(chunks, { type: cleanMime });

    if (rawBlob.size < 8192 && usedAudio && !forceVideoOnly) {
      if (statusEl) statusEl.textContent = 'Retrying video-only for mobile compatibility…';
      setTimeout(() => startStorySlideshowExport(true), 60);
      return;
    }
    if (rawBlob.size < 1024) {
      if (statusEl) statusEl.textContent = 'Browser returned an empty video. Use "This card only (PNG)" or Desktop app.';
      return;
    }
    finalizeVideoBlob(rawBlob, cleanMime, isWebm, usedAudio);
  };

  drawComposedFrame(0, 'Recording');
  const startAt = performance.now();
  let lastDrawAt = startAt;
  recorder.start();
  const stepVideo = (now) => {
    if (canceled || recorderErrored) return;
    const elapsedMs = now - startAt;
    if (now - lastDrawAt >= 30 || elapsedMs >= TOTAL_MS) {
      lastDrawAt = now;
      drawComposedFrame(elapsedMs, 'Recording');
      if (videoTrack && typeof videoTrack.requestFrame === 'function') {
        try { videoTrack.requestFrame(); } catch {}
      }
    }
    if (elapsedMs >= TOTAL_MS) {
      rafId = 0;
      if (recorder.state !== 'inactive') recorder.stop();
      return;
    }
    rafId = requestAnimationFrame(stepVideo);
  };
  rafId = requestAnimationFrame(stepVideo);
}

document.getElementById('share')?.addEventListener('click', () => openShareDialog(false));
document.getElementById('btn-share-close')?.addEventListener('click', () => {
  document.getElementById('share-dialog')?.close();
});
document.getElementById('share-dialog')?.addEventListener('close', () => {
  stopActiveStoryRecorder();
  const videoEl = document.getElementById('story-video-el');
  if (videoEl) { videoEl.pause(); videoEl.removeAttribute('src'); }
  revokeStoryVideoUrl();
});
document.getElementById('btn-share-card')?.addEventListener('click', async () => {
  document.getElementById('share-dialog')?.close();
  await exportSingleCardPng(true);
});
document.getElementById('btn-share-reddit')?.addEventListener('click', async () => {
  await copyRedditSummary();
  document.getElementById('share-dialog')?.close();
});
document.getElementById('btn-share-slideshow')?.addEventListener('click', () => {
  startStorySlideshowExport();
});
document.getElementById('btn-story-cancel')?.addEventListener('click', () => {
  stopActiveStoryRecorder();
  const chooser = document.getElementById('share-chooser');
  const exportView = document.getElementById('story-export-view');
  if (chooser) chooser.hidden = false;
  if (exportView) exportView.hidden = true;
});
document.getElementById('btn-story-remake')?.addEventListener('click', () => {
  startStorySlideshowExport();
});
document.getElementById('btn-story-save')?.addEventListener('click', async () => {
  if (!storyVideoBlob || !window.antigravityWrapped?.saveVideo) return;
  const bytes = new Uint8Array(await storyVideoBlob.arrayBuffer());
  const res = await window.antigravityWrapped.saveVideo({ bytes, defaultFileName: storyVideoName });
  if (res && res.saved) showToast('Saved ' + storyVideoName);
});
document.getElementById('btn-story-native-share')?.addEventListener('click', async () => {
  if (!storyVideoBlob || !navigator.share) return;
  const f = new File([storyVideoBlob], storyVideoName, { type: storyVideoBlob.type || 'video/mp4' });
  try {
    await navigator.share({ files: [f], title: 'Antigravity Wrapped ' + (DATA?.year || '2026') });
  } catch (e) {
    if (!e || e.name !== 'AbortError') showToast('Could not open share sheet — tap Download Video');
  }
});

document.getElementById('btn-img-close')?.addEventListener('click', () => {
  document.getElementById('img-dialog')?.close();
});

let qrTimer = null;
function markQrUsed(reason) {
  if (qrTimer) { clearInterval(qrTimer); qrTimer = null; }
  const box = document.getElementById('qr-box');
  const badge = document.getElementById('qr-used-badge');
  const cd = document.getElementById('qr-countdown');
  if (box) box.classList.add('used');
  if (badge) {
    badge.hidden = false;
    const b = badge.querySelector('b');
    const sp = badge.querySelector('span');
    if (b) b.textContent = reason === 'expired' ? 'QR Code Expired' : 'Opened on Device';
    if (sp) sp.textContent = 'This one-time code is now useless. Click Generate new QR for another.';
  }
  if (cd) {
    cd.textContent = reason === 'expired'
      ? 'Timed out after 10:00 — generate a fresh QR code.'
      : 'Opened on one device · code permanently disabled.';
  }
}

async function renderFreshPhoneQr() {
  if (!DATA || !window.antigravityWrapped?.startPhoneShare) return null;
  const res = await window.antigravityWrapped.startPhoneShare({ stats: DATA, redactProjects: redactNames });
  const box = document.getElementById('qr-box');
  const badge = document.getElementById('qr-used-badge');
  if (box) box.classList.remove('used');
  if (badge) badge.hidden = true;
  document.getElementById('qr-svg-wrap').innerHTML = res.qrSvg;
  document.getElementById('qr-url').textContent = res.url;

  if (qrTimer) clearInterval(qrTimer);
  const updateCountdown = () => {
    const leftSec = Math.max(0, Math.ceil((res.expiresAtMs - Date.now()) / 1000));
    const mm = String(Math.floor(leftSec / 60)).padStart(2, '0');
    const ss = String(leftSec % 60).padStart(2, '0');
    const cd = document.getElementById('qr-countdown');
    if (cd) {
      cd.innerHTML = leftSec > 0
        ? 'Encrypted one-time web QR · valid for <b>' + mm + ':' + ss + '</b> until scanned'
        : 'Session expired &amp; wiped.';
    }
    if (leftSec === 0) markQrUsed('expired');
  };
  updateCountdown();
  qrTimer = setInterval(updateCountdown, 1000);
  return res;
}

async function openPhoneShareModal() {
  const res = await renderFreshPhoneQr();
  if (!res) return;
  const dlg = document.getElementById('qr-dialog');
  document.getElementById('btn-qr-refresh').onclick = () => renderFreshPhoneQr();
  if (dlg && !dlg.open) dlg.showModal();
}

window.antigravityWrapped?.onPhoneShareEvent?.((info) => {
  if (!info) return;
  if (info.status === 'opened' || info.status === 'expired') {
    markQrUsed(info.status);
  }
});

document.getElementById('btn-phone')?.addEventListener('click', openPhoneShareModal);
document.getElementById('btn-qr-close')?.addEventListener('click', () => {
  document.getElementById('qr-dialog')?.close();
});
document.getElementById('qr-dialog')?.addEventListener('close', async () => {
  if (qrTimer) { clearInterval(qrTimer); qrTimer = null; }
  await window.antigravityWrapped?.stopPhoneShare?.();
});

const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

const SAMPLE_PREVIEW_STATS = {
  schemaVersion: 1, year: 2026, availableYears: [2026, 2025], timeZone: 'America/Los_Angeles', redactedProjects: false,
  totals: { sessions: 412, userPrompts: 3180, modelResponses: 4920, inputTokens: 142500000, cacheReadTokens: 4850000000, outputTokens: 68400000, totalTokens: 5060900000, cacheHitRate: 97.1, totalToolCalls: 48920, subagentSessions: 146, maxNestingDepth: 3 },
  topProjects: [{ name: 'orbital-studio', sessions: 124 }, { name: 'nebula-api', sessions: 88 }, { name: 'launch-deck', sessions: 64 }, { name: 'design-tokens', sessions: 41 }, { name: 'cli-toolkit', sessions: 29 }],
  topTools: [{ name: 'run_command', count: 14820 }, { name: 'view_file', count: 10940 }, { name: 'edit_file', count: 8410 }, { name: 'grep_search', count: 6120 }],
  toolCategories: [{ category: 'Reading & Search', count: 19200, percentage: 39.2 }, { category: 'Terminal', count: 14820, percentage: 30.3 }, { category: 'Editing', count: 10940, percentage: 22.4 }],
  activity: {
    activeDays: 164, longestStreak: 38, currentStreak: 12, peakHour: 22, peakWeekday: 'Thu',
    busiestDay: { date: '2026-10-14', prompts: 94 },
    hourlyPrompts: [110,64,28,12,8,14,42,95,140,190,215,185,170,205,224,198,182,165,154,178,240,310,386,270],
    weekdayPrompts: [{ day: 'Sun', prompts: 390 }, { day: 'Mon', prompts: 440 }, { day: 'Tue', prompts: 470 }, { day: 'Wed', prompts: 455 }, { day: 'Thu', prompts: 610 }, { day: 'Fri', prompts: 430 }, { day: 'Sat', prompts: 385 }],
    monthly: [
      { month: 'Jan', prompts: 145 }, { month: 'Feb', prompts: 190 }, { month: 'Mar', prompts: 235 },
      { month: 'Apr', prompts: 210 }, { month: 'May', prompts: 265 }, { month: 'Jun', prompts: 280 },
      { month: 'Jul', prompts: 245 }, { month: 'Aug', prompts: 295 }, { month: 'Sep', prompts: 335 },
      { month: 'Oct', prompts: 425 }, { month: 'Nov', prompts: 315 }, { month: 'Dec', prompts: 240 }
    ],
    dailyHeatmap: (() => {
      const rows = [];
      const counts = [8, 10, 12, 11, 14, 15, 13, 15, 17, 21, 15, 13];
      for (let m = 0; m < 12; m++) {
        const n = counts[m];
        const dim = new Date(2026, m + 1, 0).getDate();
        for (let i = 0; i < n; i++) {
          const day = Math.min(dim, Math.max(1, Math.round(((i + 0.5) * dim) / n)));
          const date = '2026-' + pad(m + 1) + '-' + pad(day);
          const wave = ((i * 7 + m * 11) % 9) + 1;
          const boost = m === 9 ? 16 : m >= 7 ? 7 : 0;
          rows.push({ date, prompts: 8 + wave * 3 + boost });
        }
      }
      return rows;
    })()
  },
  marathon: { steps: 248, durationMinutes: 194 },
  aura: { id: 'swarm-conductor', name: 'The Swarm Conductor', subtitle: 'Orchestrating parallel agents like a symphony' },
  sourceStatus: { dataFound: true }
};

function setPausedState(nextPaused) {
  paused = Boolean(nextPaused);
  if (!paused) ensureTick();
  const bp = document.getElementById('btn-pause');
  if (bp) {
    bp.setAttribute('aria-pressed', String(paused));
    bp.innerHTML = paused
      ? '<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><path d="M4 3l9 5-9 5z"/></svg>'
      : '<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="3.5" y="3" width="3" height="10" rx="0.8"/><rect x="9.5" y="3" width="3" height="10" rx="0.8"/></svg>';
  }
}

function setRedactState(nextRedact) {
  redactNames = Boolean(nextRedact);
  const br = document.getElementById('btn-redact');
  if (br) br.setAttribute('aria-pressed', String(redactNames));
  const c1 = document.getElementById('chk-loading-redact');
  const c2 = document.getElementById('chk-empty-redact');
  if (c1) c1.checked = redactNames;
  if (c2) c2.checked = redactNames;
}

document.getElementById('chk-loading-redact')?.addEventListener('change', (e) => setRedactState(e.target.checked));
document.getElementById('chk-empty-redact')?.addEventListener('change', (e) => setRedactState(e.target.checked));

async function loadDesktopStats(options) {
  if (!window.antigravityWrapped) return;
  if (loadingWrap) loadingWrap.hidden = false;
  if (emptyWrap) emptyWrap.hidden = true;
  try {
    DATA = await window.antigravityWrapped.getStats(options || {});
  } finally {
    if (loadingWrap) loadingWrap.hidden = true;
  }
  cur = -1;
  renderStory();
}

function openSamplePreview() {
  if (loadingWrap) loadingWrap.hidden = true;
  if (emptyWrap) emptyWrap.hidden = true;
  DATA = SAMPLE_PREVIEW_STATS;
  cur = -1;
  renderStory();
  showToast('Showing sample preview');
}

// Warm chill Rhodes electric-piano + crossfaded ambient chord progression (no pitch glides, no compressor pumping)
const AMBIENT_MODES = [
  { pad: [130.81, 196.00, 246.94], notes: [329.63, 392.00, 493.88, 587.33, 659.25] }, // Cmaj9
  { pad: [110.00, 164.81, 220.00], notes: [329.63, 392.00, 493.88, 523.25, 659.25] }, // Am9
  { pad: [87.31, 130.81, 174.61], notes: [261.63, 329.63, 392.00, 440.00, 523.25] },  // Fmaj9
  { pad: [98.00, 146.83, 196.00], notes: [293.66, 329.63, 392.00, 493.88, 587.33] },  // G6
  { pad: [164.81, 246.94, 329.63], notes: [392.00, 493.88, 587.33, 659.25, 783.99] }, // Em7
  { pad: [146.83, 220.00, 261.63], notes: [349.23, 440.00, 523.25, 659.25, 698.46] }, // Dm9
  { pad: [98.00, 130.81, 174.61], notes: [261.63, 329.63, 440.00, 523.25, 659.25] },  // Fmaj7/G
  { pad: [130.81, 196.00, 246.94], notes: [329.63, 392.00, 493.88, 659.25, 783.99] }, // Cmaj9 resolve
];
const MOTIF_PATTERN = [0, 1, 2, 3, 2, 1, 3, 4];
let audioCtx = null, masterGain = null, echoBus = null, padOscs = [], arpTimer = null, soundOn = false;
let liveAudioUrl = null, liveAudioBakePromise = null, liveAudioBuffer = null;

function createAmbientGraph(ctx, destNode) {
  // Smooth soft-clipper wave shaper prevents peaks from harsh clipping without pumping
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const x = (i * 2) / 255 - 1;
    curve[i] = Math.tanh(x * 1.4) / Math.tanh(1.4);
  }
  shaper.curve = curve;
  shaper.connect(destNode);

  const toneFilter = ctx.createBiquadFilter();
  toneFilter.type = 'lowpass';
  toneFilter.frequency.value = 2400;
  toneFilter.Q.value = 0.5;
  toneFilter.connect(shaper);

  const master = ctx.createGain();
  master.gain.value = 0.0001;
  master.connect(toneFilter);

  // Clean non-feedback soft slap delay
  const tap = ctx.createDelay(0.5);
  tap.delayTime.value = 0.22;
  const tapFilter = ctx.createBiquadFilter();
  tapFilter.type = 'lowpass';
  tapFilter.frequency.value = 1200;
  const wet = ctx.createGain();
  wet.gain.value = 0.14;

  const echo = ctx.createGain();
  echo.gain.value = 1.0;
  echo.connect(tap);
  tap.connect(tapFilter);
  tapFilter.connect(wet);
  wet.connect(master);

  const playNote = (freq, peak = 0.16, dur = 1.7, startTime = ctx.currentTime) => {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator();
    const vca = ctx.createGain(), g2 = ctx.createGain(), g3 = ctx.createGain();
    o1.type = 'sine'; o1.frequency.setValueAtTime(freq, startTime);
    o2.type = 'sine'; o2.frequency.setValueAtTime(freq * 2, startTime);
    o3.type = 'sine'; o3.frequency.setValueAtTime(freq * 3, startTime);
    g2.gain.value = 0.22;
    g3.gain.value = 0.05;

    vca.gain.setValueAtTime(0.0001, startTime);
    vca.gain.linearRampToValueAtTime(peak, startTime + 0.018);
    vca.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    o1.connect(vca);
    o2.connect(g2); g2.connect(vca);
    o3.connect(g3); g3.connect(vca);
    vca.connect(master);
    vca.connect(echo);
    o1.start(startTime); o2.start(startTime); o3.start(startTime);
    o1.stop(startTime + dur + 0.05); o2.stop(startTime + dur + 0.05); o3.stop(startTime + dur + 0.05);
  };

  // Crossfade clean polyphonic chord pads (never pitch-bend sustained sine waves!)
  const schedulePadChord = (freqs, peak = 0.065, dur = 4.2, startTime = ctx.currentTime) => {
    freqs.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, startTime);
      const voicePeak = peak / (idx === 0 ? 1.0 : 1.45);
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(voicePeak, startTime + 0.55);
      g.gain.setValueAtTime(voicePeak, startTime + Math.max(0.6, dur - 0.75));
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
      o.connect(g);
      g.connect(master);
      o.start(startTime);
      o.stop(startTime + dur + 0.06);
    });
  };

  return { master, echo, lfo: null, oscs: [], playNote, schedulePadChord };
}

function scheduleStorySoundGraph(rCtx, destNode, slideCount, slideMs, isVideoRender = false) {
  const g = createAmbientGraph(rCtx, destNode);
  const totalSec = (slideCount * slideMs) / 1000;
  const t0 = rCtx.currentTime;
  const masterPeak = isVideoRender ? 0.88 : 0.82;
  const notePeak = 0.16;
  const padPeak = 0.085;
  g.master.gain.setValueAtTime(0.0001, t0);
  g.master.gain.linearRampToValueAtTime(masterPeak, t0 + 0.15);
  if (totalSec > 0.7) {
    g.master.gain.setValueAtTime(masterPeak, t0 + totalSec - 0.65);
    g.master.gain.linearRampToValueAtTime(0.0001, t0 + totalSec);
  }
  for (let s = 0; s < slideCount; s++) {
    const m = AMBIENT_MODES[s % AMBIENT_MODES.length];
    const slideSec = (s * slideMs) / 1000;
    const barDur = slideMs / 1000 + (s < slideCount - 1 ? 0.35 : -0.1);
    g.schedulePadChord(m.pad, padPeak, Math.max(1.2, barDur), t0 + slideSec);
    // Gentle rolled chord bloom + rhythmic 8th-note melody across the bar
    for (let bi = 0; bi < 8; bi++) {
      const beatSec = bi * 0.5 + 0.03;
      if ((beatSec * 1000) < slideMs - 180) {
        const note = m.notes[MOTIF_PATTERN[bi % MOTIF_PATTERN.length]];
        g.playNote(note, bi === 0 ? notePeak * 1.1 : notePeak * 0.85, 1.55, t0 + slideSec + beatSec);
      }
    }
  }
  return g;
}

function encodeWavFromAudioBuffer(buffer) {
  const numCh = Math.min(2, buffer.numberOfChannels);
  const sr = buffer.sampleRate;
  const n = buffer.length;
  const bytesPerSample = 2;
  const dataSize = n * numCh * bytesPerSample;
  const ab = new ArrayBuffer(44 + dataSize);
  const dv = new DataView(ab);
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) dv.setUint8(off + i, str.charCodeAt(i)); };
  writeStr(0, 'RIFF'); dv.setUint32(4, 36 + dataSize, true); writeStr(8, 'WAVE');
  writeStr(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
  dv.setUint16(22, numCh, true); dv.setUint32(24, sr, true);
  dv.setUint32(28, sr * numCh * bytesPerSample, true);
  dv.setUint16(32, numCh * bytesPerSample, true); dv.setUint16(34, 16, true);
  writeStr(36, 'data'); dv.setUint32(40, dataSize, true);
  const chs = Array.from({ length: numCh }, (_, c) => buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, chs[c][i]));
      dv.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

function prebakeLiveSoundtrack() {
  if (liveAudioUrl || liveAudioBakePromise) return liveAudioBakePromise;
  const OffCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OffCtx) return null;
  liveAudioBakePromise = (async () => {
    try {
      const sr = 22050;
      const offCtx = new OffCtx(2, Math.ceil(32 * sr), sr);
      scheduleStorySoundGraph(offCtx, offCtx.destination, 8, 4000, true);
      const buf = await offCtx.startRendering();
      liveAudioBuffer = buf;
      const wavBlob = encodeWavFromAudioBuffer(buf);
      liveAudioUrl = URL.createObjectURL(wavBlob);
      const aEl = document.getElementById('ambient-audio');
      if (aEl && !aEl.src) {
        aEl.src = liveAudioUrl;
        if (soundOn) aEl.play().catch(() => {});
      }
    } catch {}
  })();
  return liveAudioBakePromise;
}

function updateSoundChord() {}

function playChimeFreq(freq = 523.25) {
  if (!soundOn || !audioCtx || !masterGain) return;
  try {
    const now = audioCtx.currentTime;
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    o.connect(g); g.connect(masterGain);
    o.start(now); o.stop(now + 0.95);
  } catch {}
}

function buildOfflineStoryAudio(slideCount, slideMs, preUnlockedCtx = null) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!preUnlockedCtx && (!Ctx || typeof MediaStreamAudioDestinationNode === 'undefined')) return null;
  try {
    const rCtx = preUnlockedCtx || new Ctx();
    if (typeof rCtx.createMediaStreamDestination !== 'function') {
      rCtx.close().catch(() => {});
      return null;
    }
    const dest = rCtx.createMediaStreamDestination();
    if (rCtx.state === 'suspended') rCtx.resume().catch(() => {});
    if (liveAudioBuffer && slideCount === 8 && slideMs === 4000) {
      const src = rCtx.createBufferSource();
      src.buffer = liveAudioBuffer;
      src.connect(dest);
      src.start(0);
    } else {
      scheduleStorySoundGraph(rCtx, dest, slideCount, slideMs, true);
    }
    return {
      audioTrack: dest.stream.getAudioTracks()[0] || null,
      cleanup: () => { rCtx.close().catch(() => {}); },
    };
  } catch {
    try { preUnlockedCtx?.close?.(); } catch {}
    return null;
  }
}

function toggleAmbientSound() {
  if (navigator.audioSession) {
    try { navigator.audioSession.type = 'playback'; } catch {}
  }
  const aEl = document.getElementById('ambient-audio');
  soundOn = !soundOn;
  if (soundOn) {
    if (aEl) {
      if (liveAudioUrl) {
        if (aEl.src !== liveAudioUrl) aEl.src = liveAudioUrl;
        aEl.volume = 0.85;
        aEl.play().catch(() => {});
      } else {
        // Trigger synchronous unlock inside user tap, then play baked track as soon as ready
        prebakeLiveSoundtrack();
        aEl.play().catch(() => {});
      }
    }
  } else if (aEl) {
    aEl.pause();
  }
  const bs = document.getElementById('btn-sound');
  if (bs) {
    bs.setAttribute('aria-pressed', String(soundOn));
    bs.innerHTML = soundOn
      ? '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3.2L4.6 6H2.2v4h2.4L8 12.8V3.2z"/><path d="M11 5.4a3.6 3.6 0 010 5.2M13.2 3.5a6.4 6.4 0 010 9"/></svg>'
      : '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3.2L4.6 6H2.2v4h2.4L8 12.8V3.2z"/><path d="M11.2 5.6l3.2 4.8M14.4 5.6l-3.2 4.8"/></svg>';
  }
  showToast(soundOn ? 'Soundtrack on' : 'Sound muted');
}
document.getElementById('btn-sound')?.addEventListener('click', toggleAmbientSound);

const SUMMARY_FBS = [
  'conic-gradient(from 250deg at 40% 20%, #2b7fff, #4fac98, #34a853, #fbbc04, #ea4335, #8b6eff, #080a0f, #2b7fff)',
  'radial-gradient(circle at 45% 20%, #5a7599, #1c283d 42%, #080a0f 76%)',
  'radial-gradient(circle at 45% 20%, #fbbc04, #ea4335 42%, #080a0f 76%)',
  'radial-gradient(circle at 45% 20%, #8b6eff, #b8679a 42%, #080a0f 76%)'
];
deck?.addEventListener('click', (e) => {
  const qBtn = e.target.closest('.quiz-btn');
  if (qBtn) {
    const wrap = qBtn.closest('.quiz-wrap');
    const card = qBtn.closest('.card-4');
    if (wrap && card && card.classList.contains('quiz-locked')) {
      const answer = wrap.dataset.answer;
      const guess = qBtn.dataset.guess;
      const ph = DATA?.activity?.peakHour ?? 22;
      quizRevealed = true;
      quizVerdictText = guess === answer
        ? 'Spot on — ' + hr(ph) + ' is your peak hour'
        : 'Close — you actually peaked at ' + hr(ph);
      const verdictEl = card.querySelector('#quiz-verdict');
      if (verdictEl) {
        verdictEl.textContent = quizVerdictText;
        verdictEl.hidden = false;
      }
      qBtn.classList.add('hit');
      card.classList.remove('quiz-locked');
      elapsed = 0;
      countUp(card);
      playChimeFreq(guess === answer ? 783.99 : 587.33);
    }
    return;
  }
  const tBtn = e.target.closest('.theme-btn');
  if (tBtn) {
    const idx = parseInt(tBtn.dataset.theme || '0', 10) || 0;
    summaryTheme = idx;
    dirty = true;
    ensureTick();
    tBtn.closest('.theme-bar')?.querySelectorAll('.theme-btn').forEach((b) => {
      b.classList.toggle('on', parseInt(b.dataset.theme || '0', 10) === idx);
    });
    const sumCard = tBtn.closest('.card-7');
    if (sumCard) sumCard.style.setProperty('--fb', SUMMARY_FBS[idx] || SUMMARY_FBS[0]);
    playChimeFreq(523.25 + idx * 65);
    return;
  }
  if (e.target.closest('#btn-copy-reddit')) {
    copyRedditSummary();
  }
});

document.querySelectorAll('[data-check-update]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    await window.antigravityWrapped?.checkForUpdates?.();
  });
});

document.getElementById('btn-prev')?.addEventListener('click', () => go(cur - 1));
document.getElementById('btn-next')?.addEventListener('click', () => go(cur + 1));
document.getElementById('btn-pause')?.addEventListener('click', () => { setPausedState(!paused); showToast(paused ? 'Paused' : 'Playing'); });
document.getElementById('btn-redact')?.addEventListener('click', () => {
  setRedactState(!redactNames);
  renderStory();
  showToast(redactNames ? 'Project names hidden' : 'Project names visible');
});
function toggleRoastMode() {
  roastMode = !roastMode;
  const br = document.getElementById('btn-roast');
  if (br) br.setAttribute('aria-pressed', String(roastMode));
  renderStory();
  showToast(roastMode ? 'Roast Mode on' : 'Roast Mode off');
}
document.getElementById('btn-roast')?.addEventListener('click', toggleRoastMode);

let browserImportedTranscripts = null;
function initWebImportModal() {
  if (APP_MODE !== 'demo') return;
  const dlg = document.getElementById('web-import-dialog');
  const zone = document.getElementById('web-drop-zone');
  const pickBtn = document.getElementById('btn-web-pick');
  const dirInput = document.getElementById('web-dir-input');
  const statusEl = document.getElementById('web-import-status');
  const yearPills = document.getElementById('web-year-pills');
  const pathCode = document.getElementById('web-path-code');
  const copyPathBtn = document.getElementById('btn-web-copy-path');
  const openBtn = document.getElementById('btn-web-folder');

  const isWin = /win/i.test(navigator.platform || navigator.userAgent || '');
  const defaultPath = isWin ? '%USERPROFILE%\\\\.gemini\\\\antigravity' : '~/.gemini/antigravity';
  if (pathCode) pathCode.textContent = defaultPath;
  copyPathBtn?.addEventListener('click', async () => {
    try { await navigator.clipboard?.writeText(defaultPath); } catch {}
    showToast('Copied folder path — paste it in the picker');
  });

  const renderYearPills = (stats) => {
    if (!yearPills) return;
    if (!browserImportedTranscripts) { yearPills.hidden = true; return; }
    const yrs = stats.availableYears || [];
    yearPills.hidden = false;
    yearPills.innerHTML = yrs.map(y =>
      '<button type="button" class="web-year-pill' + (stats.year === y ? ' on' : '') + '" data-byear="' + y + '">' + y + '</button>'
    ).join('')
    + '<button type="button" class="web-year-pill' + (stats.year === 'all' ? ' on' : '') + '" data-byear="all">All</button>'
    + '<button type="button" class="web-year-pill" data-byear="demo">Back to demo</button>';
  };

  yearPills?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-byear]');
    if (!b) return;
    const val = b.dataset.byear;
    if (val === 'demo') {
      browserImportedTranscripts = null;
      DATA = SAMPLE_PREVIEW_STATS;
      openBtn?.classList.remove('has-local');
      if (openBtn?.querySelector('span')) openBtn.querySelector('span').textContent = 'Your logs';
      cur = 0;
      renderStory();
      renderYearPills(DATA);
      dlg?.close();
      showToast('Switched back to sample demo');
      return;
    }
    if (!browserImportedTranscripts) return;
    const nextStats = aggregateBrowserMetrics(browserImportedTranscripts, val === 'all' ? 'all' : Number(val));
    DATA = nextStats;
    cur = 0;
    renderStory();
    renderYearPills(DATA);
    dlg?.close();
  });

  const ingestEntries = async (entries) => {
    if (!entries || !entries.length) {
      if (statusEl) { statusEl.hidden = false; statusEl.textContent = 'No transcript.jsonl files found. Select ~/.gemini/antigravity or its brain folder.'; }
      return;
    }
    if (statusEl) { statusEl.hidden = false; statusEl.textContent = 'Found ' + entries.length + ' sessions — parsing locally (0 bytes uploaded)…'; }
    const transcripts = await runBrowserTranscriptScan(entries, (done, total) => {
      if (statusEl) statusEl.textContent = 'Parsed ' + done + ' / ' + total + ' sessions locally…';
    });
    const stats = aggregateBrowserMetrics(transcripts);
    if (!stats.sourceStatus.dataFound) {
      if (statusEl) statusEl.textContent = 'Scanned ' + entries.length + ' files, but no valid Antigravity events were found.';
      return;
    }
    browserImportedTranscripts = transcripts;
    DATA = stats;
    cur = -1;
    renderStory();
    renderYearPills(DATA);
    openBtn?.classList.add('has-local');
    if (openBtn?.querySelector('span')) openBtn.querySelector('span').textContent = 'Loaded (' + stats.totals.sessions + ')';
    if (statusEl) statusEl.textContent = 'Loaded ' + nf(stats.totals.sessions) + ' sessions · ' + nf(stats.totals.userPrompts) + ' prompts (100% in-browser)';
    showToast('Loaded ' + nf(stats.totals.sessions) + ' local sessions!');
    setTimeout(() => { if (dlg?.open) dlg.close(); }, 350);
  };

  openBtn?.addEventListener('click', () => {
    if (DATA) renderYearPills(DATA);
    if (dlg && !dlg.open) dlg.showModal();
  });
  document.getElementById('btn-web-import-close')?.addEventListener('click', () => dlg?.close());

  pickBtn?.addEventListener('click', async () => {
    if (typeof window.showDirectoryPicker === 'function') {
      try {
        const dirHandle = await window.showDirectoryPicker({ mode: 'read' });
        if (statusEl) { statusEl.hidden = false; statusEl.textContent = 'Scanning folder locally…'; }
        const entries = await collectFromDirectoryHandle(dirHandle);
        await ingestEntries(entries);
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    dirInput?.click();
  });

  dirInput?.addEventListener('change', async () => {
    const files = dirInput.files;
    if (files && files.length) {
      const entries = collectFromFileList(files);
      await ingestEntries(entries);
      dirInput.value = '';
    }
  });

  zone?.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone?.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone?.addEventListener('drop', async (e) => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    if (e.dataTransfer?.items?.length) {
      if (statusEl) { statusEl.hidden = false; statusEl.textContent = 'Inspecting dropped folder locally…'; }
      const entries = await collectFromDropItems(e.dataTransfer.items);
      await ingestEntries(entries);
    }
  });
}
initWebImportModal();
function toggleMobileView() {
  forceMobileView = !forceMobileView;
  fit();
  dirty = true;
  showToast(forceMobileView ? '9:16 mobile preview' : 'Full widescreen view');
}
document.getElementById('btn-view')?.addEventListener('click', toggleMobileView);
const pickDesktopFolder = async () => {
  const picked = await window.antigravityWrapped?.selectDataDir();
  if (picked) await loadDesktopStats({ dataDir: picked, redactProjects: redactNames });
};
document.getElementById('btn-folder')?.addEventListener('click', pickDesktopFolder);
document.getElementById('btn-empty-folder')?.addEventListener('click', pickDesktopFolder);
document.getElementById('btn-loading-folder')?.addEventListener('click', pickDesktopFolder);
document.getElementById('btn-empty-demo')?.addEventListener('click', openSamplePreview);
document.getElementById('btn-loading-demo')?.addEventListener('click', openSamplePreview);

if (window.antigravityWrapped?.onMenuAction) {
  window.antigravityWrapped.onMenuAction(async (action) => {
    if (!action) return;
    if (action.type === 'toggle-redact') {
      setRedactState(!redactNames);
      renderStory();
      showToast(redactNames ? 'Project names hidden' : 'Project names visible');
    } else if (action.type === 'toggle-pause') {
      setPausedState(!paused);
      showToast(paused ? 'Paused' : 'Playing');
    } else if (action.type === 'set-year') {
      await loadDesktopStats({ year: action.year, redactProjects: redactNames });
    } else if (action.type === 'set-folder') {
      await loadDesktopStats({ dataDir: action.dataDir, redactProjects: redactNames });
    } else if (action.type === 'share') {
      await exportSingleCardPng(false);
    } else if (action.type === 'story-video') {
      openShareDialog(true);
    } else if (action.type === 'phone-share') {
      await openPhoneShareModal();
    }
  });
}

addEventListener('keydown', e => {
  const modalOpen = document.getElementById('qr-dialog')?.open || document.getElementById('img-dialog')?.open || document.getElementById('share-dialog')?.open || document.getElementById('web-import-dialog')?.open;
  if (modalOpen) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
  else if (e.key === ' ') { e.preventDefault(); setPausedState(!paused); }
  else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); toggleMobileView(); }
  else if (e.key === 'a' || e.key === 'A') { e.preventDefault(); toggleAmbientSound(); }
  else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); toggleRoastMode(); }
});

addEventListener('hashchange', async () => {
  if (APP_MODE === 'desktop') return;
  const fromHash = await decodeHashPayload();
  if (fromHash && fromHash.expiredDrop) {
    stage.hidden = true;
    emptyWrap.hidden = false;
    document.getElementById('empty-title').textContent = 'One-time QR link already opened or expired';
    document.getElementById('empty-desc').textContent = 'This encrypted QR link burns after one scan (or when closed on the desktop app). Generate a fresh QR code in Antigravity Wrapped to view it again.';
    return;
  }
  if (fromHash) { DATA = fromHash; redactNames = Boolean(DATA.redactedProjects); cur = -1; renderStory(); }
  else if (/^#([1-9])$/.test(location.hash)) go(parseInt(location.hash.slice(1), 10) - 1);
});
addEventListener('resize', fit);
document.addEventListener('visibilitychange', () => {
  dirty = true;
  if (!document.hidden) ensureTick();
});

(async () => {
  if (APP_MODE === 'desktop') {
    await loadDesktopStats({ redactProjects: redactNames });
  } else {
    const hashStats = await decodeHashPayload();
    if (hashStats && hashStats.expiredDrop) {
      stage.hidden = true;
      emptyWrap.hidden = false;
      document.getElementById('empty-title').textContent = 'One-time QR link already opened or expired';
      document.getElementById('empty-desc').textContent = 'This encrypted QR link burns after one scan (or when closed on the desktop app). Generate a fresh QR code in Antigravity Wrapped to view it again.';
    } else {
      if (hashStats) {
        DATA = hashStats;
        redactNames = Boolean(DATA.redactedProjects);
      }
      const autoOpenImport = APP_MODE === 'demo' && location.hash === '#import';
      renderStory();
      document.fonts?.ready.then(() => { fitText(true); });
      if (autoOpenImport) {
        const importDlg = document.getElementById('web-import-dialog');
        if (importDlg && !importDlg.open) importDlg.showModal();
      }
    }
  }
  ensureTick();
})();
</script>
</body>
</html>`;
}
