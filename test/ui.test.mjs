import assert from 'node:assert/strict';
import test from 'node:test';
import { renderWrappedHtml, safeJsonForScript } from '../src/ui/deck-template.mjs';

test('safeJsonForScript escapes script-breaking characters', () => {
  const escaped = safeJsonForScript({ name: '</script><img onerror=alert(1)>' });
  assert.ok(!escaped.includes('</script>'));
  assert.ok(escaped.includes('\\u003c/script\\u003e'));
});

test('renderWrappedHtml enforces strict zero-network CSP in standalone and desktop modes', () => {
  const sample = {
    schemaVersion: 1,
    year: 2026,
    availableYears: [2026],
    timeZone: 'UTC',
    redactedProjects: false,
    totals: {
      sessions: 1,
      userPrompts: 2,
      modelResponses: 2,
      inputTokens: 100,
      cacheReadTokens: 200,
      outputTokens: 50,
      totalTokens: 350,
      cacheHitRate: 66.7,
      totalToolCalls: 3,
      subagentSessions: 0,
      maxNestingDepth: 0,
    },
    topProjects: [{ name: '<script>evil</script>', sessions: 1, prompts: 2, tokens: 350 }],
    topTools: [{ name: 'run_command', count: 3, category: 'Terminal' }],
    toolCategories: [{ category: 'Terminal', count: 3, percentage: 100 }],
    activity: {
      activeDays: 1,
      longestStreak: 1,
      currentStreak: 1,
      peakHour: 14,
      peakWeekday: 'Thu',
      busiestDay: { date: '2026-01-01', prompts: 2, tokens: 350, sessions: 1 },
      hourlyPrompts: new Array(24).fill(0),
      weekdayPrompts: [],
      monthly: [],
      dailyHeatmap: [],
    },
    marathon: null,
    aura: {
      id: 'deep-explorer',
      name: 'The Deep Explorer',
      subtitle: 'Balanced work',
      reason: 'Sample',
    },
    sourceStatus: {
      dataFound: true,
      sqliteAvailable: true,
      transcriptFilesScanned: 1,
      malformedLines: 0,
      skippedOversizedLines: 0,
    },
  };

  const standalone = renderWrappedHtml(sample, { mode: 'standalone', allowGoogleFonts: false });
  assert.ok(standalone.includes("default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'"));
  assert.ok(!standalone.includes('fonts.googleapis.com'));
  assert.ok(!standalone.includes('<script>evil</script>'));
  assert.ok(standalone.includes('agywrapped.yassinr.me'));
  assert.ok(standalone.includes('yassinr.me'));
  assert.ok(standalone.includes('potakaaa'));
  assert.ok(!standalone.includes('id="credit"'));

  const desktop = renderWrappedHtml(null, { mode: 'desktop', allowGoogleFonts: false });
  assert.ok(desktop.includes('id="share"'));
  assert.ok(desktop.includes('onMenuAction'));
  assert.ok(!desktop.includes('fonts.googleapis.com'));

  const demo = renderWrappedHtml(sample, { mode: 'demo', allowGoogleFonts: true });
  assert.ok(demo.includes('fonts.googleapis.com'));
  assert.ok(demo.includes('Google+Sans+Flex'));
  assert.ok(demo.includes('media-src blob:;'));
  assert.ok(demo.includes('id="btn-share-slideshow"'));
  assert.ok(demo.includes('id="btn-roast"'));
  assert.ok(!demo.includes('id="btn-web-folder"'));
  assert.ok(!demo.includes('id="web-import-dialog"'));
  assert.ok(demo.includes('id="btn-share-reddit"'));
  assert.ok(demo.includes('id="btn-copy-reddit"'));
  assert.ok(desktop.includes('id="btn-roast"'));
  assert.ok(!desktop.includes('id="btn-web-folder"'));
  assert.ok(desktop.includes('id="btn-story-save"'));
  assert.ok(demo.includes('id="btn-story-dl"'));

  for (const htmlDoc of [standalone, desktop, demo]) {
    for (const m of htmlDoc.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      assert.doesNotThrow(() => new Function(m[1]), 'Generated inline <script> must be syntactically valid JS');
    }
  }
});
