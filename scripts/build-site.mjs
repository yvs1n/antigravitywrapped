import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderWrappedHtml } from '../src/ui/deck-template.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.join(__dirname, '..', 'site');
fs.mkdirSync(siteDir, { recursive: true });

// 100% synthetic sample data for the public interactive demo
const SYNTHETIC_DEMO_STATS = {
  schemaVersion: 1,
  year: 2026,
  availableYears: [2026, 2025],
  timeZone: 'America/Los_Angeles',
  redactedProjects: false,
  totals: {
    sessions: 412,
    userPrompts: 3180,
    modelResponses: 4920,
    inputTokens: 142_500_000,
    cacheReadTokens: 4_850_000_000,
    outputTokens: 68_400_000,
    totalTokens: 5_060_900_000,
    cacheHitRate: 97.1,
    totalToolCalls: 48_920,
    subagentSessions: 146,
    maxNestingDepth: 3,
  },
  topProjects: [
    { name: 'orbital-studio', sessions: 124, prompts: 980, tokens: 1_940_000_000 },
    { name: 'nebula-api', sessions: 88, prompts: 710, tokens: 1_210_000_000 },
    { name: 'launch-deck', sessions: 64, prompts: 520, tokens: 780_000_000 },
    { name: 'design-tokens', sessions: 41, prompts: 310, tokens: 430_000_000 },
    { name: 'cli-toolkit', sessions: 29, prompts: 205, tokens: 260_000_000 },
  ],
  topTools: [
    { name: 'run_command', count: 14820, category: 'Terminal' },
    { name: 'view_file', count: 10940, category: 'Reading & Search' },
    { name: 'edit_file', count: 8410, category: 'Editing' },
    { name: 'grep_search', count: 6120, category: 'Reading & Search' },
    { name: 'invoke_subagent', count: 1840, category: 'Agents & Workflows' },
  ],
  toolCategories: [
    { category: 'Reading & Search', count: 19200, percentage: 39.2 },
    { category: 'Terminal', count: 14820, percentage: 30.3 },
    { category: 'Editing', count: 11200, percentage: 22.9 },
    { category: 'Agents & Workflows', count: 2450, percentage: 5.0 },
  ],
  activity: {
    activeDays: 164,
    longestStreak: 38,
    currentStreak: 12,
    peakHour: 22,
    peakWeekday: 'Thu',
    busiestDay: { date: '2026-10-14', prompts: 94, tokens: 142_000_000, sessions: 9 },
    hourlyPrompts: [
      110, 64, 28, 12, 8, 14, 42, 95, 140, 190, 215, 185,
      170, 205, 224, 198, 182, 165, 154, 178, 240, 310, 386, 270,
    ],
    weekdayPrompts: [
      { day: 'Sun', prompts: 280 },
      { day: 'Mon', prompts: 460 },
      { day: 'Tue', prompts: 495 },
      { day: 'Wed', prompts: 510 },
      { day: 'Thu', prompts: 615 },
      { day: 'Fri', prompts: 480 },
      { day: 'Sat', prompts: 340 },
    ],
    monthly: [
      { month: 'Jan', prompts: 145, tokens: 210_000_000 },
      { month: 'Feb', prompts: 190, tokens: 290_000_000 },
      { month: 'Mar', prompts: 235, tokens: 380_000_000 },
      { month: 'Apr', prompts: 210, tokens: 330_000_000 },
      { month: 'May', prompts: 265, tokens: 420_000_000 },
      { month: 'Jun', prompts: 280, tokens: 450_000_000 },
      { month: 'Jul', prompts: 245, tokens: 390_000_000 },
      { month: 'Aug', prompts: 295, tokens: 470_000_000 },
      { month: 'Sep', prompts: 335, tokens: 530_000_000 },
      { month: 'Oct', prompts: 425, tokens: 690_000_000 },
      { month: 'Nov', prompts: 315, tokens: 510_000_000 },
      { month: 'Dec', prompts: 240, tokens: 390_900_000 },
    ],
    dailyHeatmap: (() => {
      const rows = [];
      const counts = [8, 10, 12, 11, 14, 15, 13, 15, 17, 21, 15, 13];
      for (let m = 0; m < 12; m++) {
        const n = counts[m];
        const dim = new Date(2026, m + 1, 0).getDate();
        for (let i = 0; i < n; i++) {
          const day = Math.min(dim, Math.max(1, Math.round(((i + 0.5) * dim) / n)));
          const date = `2026-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const wave = ((i * 7 + m * 11) % 9) + 1;
          const boost = m === 9 ? 16 : m >= 7 ? 7 : 0;
          const prompts = 8 + wave * 3 + boost;
          rows.push({ date, prompts, tokens: prompts * 1_550_000, sessions: 1 + (wave % 3) });
        }
      }
      return rows;
    })(),
  },
  marathon: {
    steps: 248,
    prompts: 38,
    tokens: 94_000_000,
    durationMinutes: 185,
    project: 'orbital-studio',
  },
  aura: {
    id: 'swarm-conductor',
    name: 'The Swarm Conductor',
    subtitle: 'Orchestrating parallel agents like a symphony',
    reason: '146 subagent runs with depth up to 3.',
  },
  sourceStatus: {
    dataFound: true,
    sqliteAvailable: true,
    transcriptFilesScanned: 412,
    malformedLines: 0,
    skippedOversizedLines: 0,
  },
};

const demoHtml = renderWrappedHtml(SYNTHETIC_DEMO_STATS, {
  mode: 'demo',
  allowGoogleFonts: true,
  fontBaseUrl: './assets/',
  title: 'Antigravity Wrapped · Interactive Demo',
});

fs.writeFileSync(path.join(siteDir, 'demo.html'), demoHtml, 'utf8');
console.log('Built site/demo.html');
