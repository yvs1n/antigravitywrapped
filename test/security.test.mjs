import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('src/core has zero network imports or fetch calls', () => {
  const coreDir = path.join(ROOT, 'src', 'core');
  const files = fs.readdirSync(coreDir).filter((f) => f.endsWith('.mjs'));
  assert.ok(files.length >= 5);

  const forbiddenPatterns = [
    /node:http/,
    /node:https/,
    /node:net/,
    /node:dgram/,
    /node:tls/,
    /\bfetch\s*\(/,
    /XMLHttpRequest/,
  ];

  for (const file of files) {
    const content = fs.readFileSync(path.join(coreDir, file), 'utf8');
    for (const pattern of forbiddenPatterns) {
      assert.ok(!pattern.test(content), `${file} matched forbidden network pattern ${pattern}`);
    }
  }
});

test('Electron desktop shell enforces strict sandbox and outbound network block', () => {
  const mainJs = fs.readFileSync(path.join(ROOT, 'desktop', 'main.cjs'), 'utf8');
  assert.ok(mainJs.includes('contextIsolation: true'));
  assert.ok(mainJs.includes('nodeIntegration: false'));
  assert.ok(mainJs.includes('sandbox: true'));
  assert.ok(mainJs.includes('webSecurity: true'));
  assert.ok(mainJs.includes('webRequest.onBeforeRequest'));
  assert.ok(mainJs.includes("setWindowOpenHandler(() => ({ action: 'deny' }))"));

  const preloadJs = fs.readFileSync(path.join(ROOT, 'desktop', 'preload.cjs'), 'utf8');
  assert.ok(preloadJs.includes('contextBridge.exposeInMainWorld'));
  assert.ok(!preloadJs.includes("require('node:fs')"));
  assert.ok(!preloadJs.includes("require('node:child_process')"));
});

test('UI styles and site avoid 100vh and credit MIT source author', () => {
  const uiStyles = fs.readFileSync(path.join(ROOT, 'src', 'ui', 'styles.mjs'), 'utf8');
  const siteIndex = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');
  const license = fs.readFileSync(path.join(ROOT, 'LICENSE'), 'utf8');

  assert.ok(!/\b100vh\b/.test(uiStyles), 'UI styles must use 100dvh/100svh instead of 100vh');
  assert.ok(!/\b100vh\b/.test(siteIndex), 'site/index.html must use 100svh/100dvh instead of 100vh');
  assert.ok(siteIndex.includes('potakaaa'));
  assert.ok(license.includes('Rald Helbiro'));
});

test('desktop macOS build configures afterPack ad-hoc signing and entitlements', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'desktop', 'package.json'), 'utf8'));
  assert.equal(pkg.build.afterPack, './scripts/after-pack.cjs');
  assert.equal(pkg.build.mac.entitlements, 'entitlements.mac.plist');
  assert.equal(pkg.build.mac.entitlementsInherit, 'entitlements.mac.plist');
  assert.ok(fs.existsSync(path.join(ROOT, 'desktop', 'scripts', 'after-pack.cjs')));
  assert.ok(fs.existsSync(path.join(ROOT, 'desktop', 'entitlements.mac.plist')));
});

test('desktop built-in updater and encrypted drop pin Cloudflare/GitHub hosts', () => {
  const preload = fs.readFileSync(path.join(ROOT, 'desktop', 'preload.cjs'), 'utf8');
  const main = fs.readFileSync(path.join(ROOT, 'desktop', 'main.cjs'), 'utf8');
  const ui = fs.readFileSync(path.join(ROOT, 'src', 'ui', 'deck-template.mjs'), 'utf8');
  const worker = fs.readFileSync(path.join(ROOT, 'worker', 'src', 'index.ts'), 'utf8');
  assert.ok(preload.includes('checkForUpdates'));
  assert.ok(preload.includes('saveVideo'));
  assert.ok(preload.includes('onPhoneShareEvent'));
  assert.ok(main.includes('wrapped:checkForUpdates'));
  assert.ok(main.includes('wrapped:saveVideo'));
  assert.ok(main.includes('MAX_VIDEO_BYTES'));
  assert.ok(main.includes('aes-256-gcm'));
  assert.ok(main.includes('ALLOWED_DROP_HOSTS'));
  assert.ok(main.includes('ALLOWED_UPDATE_HOSTS'));
  assert.ok(main.includes('SHA256SUMS.TXT'));
  assert.ok(main.includes('Check for Updates'));
  assert.ok(ui.includes('AES-GCM'));
  assert.ok(worker.includes('OneTimeDropDO'));
});
