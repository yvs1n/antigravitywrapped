/**
 * Returns an inline browser-only Antigravity folder scanner and metrics aggregator
 * for `mode === 'demo'`. Parses `transcript.jsonl` files 100% locally inside the tab
 * with zero network uploads.
 *
 * @returns {string}
 */
export function buildBrowserScannerScript() {
  return `
const BROWSER_TOOL_CATS = new Map([
  ['edit_file', 'Editing'], ['replace_file_content', 'Editing'], ['multi_replace_file_content', 'Editing'], ['write_file', 'Editing'], ['write_to_file', 'Editing'],
  ['read_file', 'Reading & Search'], ['view_file', 'Reading & Search'], ['view_file_outline', 'Reading & Search'], ['view_code_item', 'Reading & Search'],
  ['grep_search', 'Reading & Search'], ['find_by_name', 'Reading & Search'], ['list_dir', 'Reading & Search'], ['search_web', 'Reading & Search'], ['read_resource', 'Reading & Search'], ['list_resources', 'Reading & Search'],
  ['run_command', 'Terminal'], ['command_status', 'Terminal'], ['send_command_input', 'Terminal'], ['manage_task', 'Terminal'],
  ['invoke_subagent', 'Agents & Workflows'], ['define_subagent', 'Agents & Workflows'], ['manage_subagents', 'Agents & Workflows'], ['send_message', 'Agents & Workflows'], ['swarm', 'Agents & Workflows'], ['run_workflow', 'Agents & Workflows'],
  ['browser', 'Browser & UI'], ['click', 'Browser & UI'], ['navigate_page', 'Browser & UI'], ['new_page', 'Browser & UI'], ['take_screenshot', 'Browser & UI'], ['take_snapshot', 'Browser & UI'], ['evaluate_script', 'Browser & UI'],
]);
const BROWSER_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const BROWSER_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function brCleanLabel(val, maxLen = 48) {
  if (typeof val !== 'string') return '';
  let out = '';
  for (let i = 0; i < val.length; i++) {
    const code = val.charCodeAt(i);
    if (code >= 32 && code !== 127) out += val[i];
  }
  return out.trim().slice(0, maxLen);
}

function brNonNegInt(val) {
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
}

function brCreateDatePartsExtractor() {
  let tz = 'UTC';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch {}
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const cache = new Map();
  const getOffsetMs = (ms) => {
    const bucket = Math.floor(ms / 900_000);
    let off = cache.get(bucket);
    if (off !== undefined) return off;
    const sampleMs = bucket * 900_000;
    const parts = dtf.formatToParts(new Date(sampleMs));
    let y = 0, m = 1, d = 1, h = 0, min = 0;
    for (const p of parts) {
      if (p.type === 'year') y = Number(p.value);
      else if (p.type === 'month') m = Number(p.value);
      else if (p.type === 'day') d = Number(p.value);
      else if (p.type === 'hour') h = Number(p.value) % 24;
      else if (p.type === 'minute') min = Number(p.value);
    }
    off = Date.UTC(y, m - 1, d, h, min) - sampleMs;
    if (cache.size > 4096) cache.clear();
    cache.set(bucket, off);
    return off;
  };
  return {
    timeZone: tz,
    getParts: (ms) => {
      const dt = new Date(ms + getOffsetMs(ms));
      const year = dt.getUTCFullYear();
      const month = dt.getUTCMonth() + 1;
      const day = dt.getUTCDate();
      const hour = dt.getUTCHours();
      const weekday = dt.getUTCDay();
      const mm = month < 10 ? '0' + month : String(month);
      const dd = day < 10 ? '0' + day : String(day);
      return { year, month, day, hour, weekday, dateKey: year + '-' + mm + '-' + dd };
    },
  };
}

function brDateKeyToDay(k) {
  const [y, m, d] = k.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

function brComputeStreaks(sortedDates, refDateKey) {
  if (!sortedDates.length) return { longestStreak: 0, currentStreak: 0 };
  let longest = 1, run = 1;
  for (let i = 1; i < sortedDates.length; i++) {
    const prev = brDateKeyToDay(sortedDates[i - 1]), curr = brDateKeyToDay(sortedDates[i]);
    if (curr - prev === 1) { run++; if (run > longest) longest = run; }
    else if (curr > prev) run = 1;
  }
  const diff = brDateKeyToDay(refDateKey) - brDateKeyToDay(sortedDates[sortedDates.length - 1]);
  return { longestStreak: longest, currentStreak: diff <= 1 ? run : 0 };
}

function brComputeAura(s) {
  if (s.totalPrompts === 0 && s.totalTokens === 0 && s.totalToolCalls === 0) {
    return { id: 'blank-canvas', name: 'The Blank Canvas', subtitle: 'Ready for your first prompt in Antigravity', reason: 'No recorded activity found for this period.' };
  }
  const night = s.hourlyPrompts[22] + s.hourlyPrompts[23] + s.hourlyPrompts[0] + s.hourlyPrompts[1] + s.hourlyPrompts[2] + s.hourlyPrompts[3] + s.hourlyPrompts[4];
  const morning = s.hourlyPrompts[5] + s.hourlyPrompts[6] + s.hourlyPrompts[7] + s.hourlyPrompts[8] + s.hourlyPrompts[9];
  const pd = Math.max(1, s.totalPrompts), td = Math.max(1, s.totalToolCalls);
  const termR = (s.categoryCounts.get('Terminal') || 0) / td;
  const editR = (s.categoryCounts.get('Editing') || 0) / td;
  if (s.subagentSessions >= 10 || s.maxNestingDepth >= 2) {
    return { id: 'swarm-conductor', name: 'The Swarm Conductor', subtitle: 'Orchestrating parallel agents like a symphony', reason: s.subagentSessions + ' subagent runs detected.' };
  }
  if (night / pd >= 0.35 && s.totalPrompts >= 5) {
    return { id: 'night-owl', name: 'The Midnight Compiler', subtitle: 'Peak creativity strikes after 10 PM', reason: Math.round((night / pd) * 100) + '% of prompts fired late at night.' };
  }
  if (morning / pd >= 0.30 && s.totalPrompts >= 5) {
    return { id: 'dawn-architect', name: 'The Dawn Architect', subtitle: 'Shipping clean code before noon', reason: Math.round((morning / pd) * 100) + '% of prompts started in early morning hours.' };
  }
  if (s.cacheHitRate >= 75 && s.totalTokens >= 1_000_000) {
    return { id: 'cache-whisperer', name: 'The Context Whisperer', subtitle: 'Deep, focused sessions with massive context reuse', reason: s.cacheHitRate + '% cache hit efficiency across long-running threads.' };
  }
  if (termR >= 0.25 && s.totalToolCalls >= 10) {
    return { id: 'terminal-tactician', name: 'The Terminal Tactician', subtitle: 'Build, test, verify — straight from the shell', reason: Math.round(termR * 100) + '% of all tool calls ran terminal commands.' };
  }
  if (editR >= 0.32 && s.totalToolCalls >= 10) {
    return { id: 'precision-builder', name: 'The Precision Builder', subtitle: 'Turning ideas directly into shipped files', reason: Math.round(editR * 100) + '% of tool calls created or edited code.' };
  }
  return { id: 'deep-explorer', name: 'The Deep Explorer', subtitle: 'Curious, methodical, and thorough across codebases', reason: 'Balanced exploration, planning, and implementation across sessions.' };
}

function brProcessJsonLine(line, out) {
  if (!line || !line.trim()) return;
  if (line.length > 10 * 1024 * 1024) { out.skippedOversizedLines++; return; }
  if (!line.includes('created_at')) return;
  let raw;
  try { raw = JSON.parse(line); } catch { out.malformedLines++; return; }
  if (!raw || typeof raw !== 'object') { out.malformedLines++; return; }
  const tsMs = typeof raw.created_at === 'string' ? Date.parse(raw.created_at) : NaN;
  if (!Number.isFinite(tsMs)) return;
  const toolNames = [];
  if (Array.isArray(raw.tool_calls)) {
    for (const tc of raw.tool_calls) {
      if (!tc || typeof tc !== 'object') continue;
      const nm = brCleanLabel(tc.name ?? tc.tool_name, 64);
      if (nm) toolNames.push(nm);
    }
  }
  out.events.push({
    tsMs,
    type: brCleanLabel(raw.type, 32) || 'UNKNOWN',
    source: brCleanLabel(raw.source, 32) || 'UNKNOWN',
    inputTokens: brNonNegInt(raw.input_tokens),
    cacheReadTokens: brNonNegInt(raw.cache_read_tokens),
    outputTokens: brNonNegInt(raw.output_tokens),
    toolNames,
  });
}

async function parseBrowserTranscriptFile(file) {
  const out = { events: [], malformedLines: 0, skippedOversizedLines: 0 };
  if (typeof TextDecoderStream === 'function' && typeof file.stream === 'function') {
    const reader = file.stream().pipeThrough(new TextDecoderStream()).getReader();
    let carry = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = carry + value;
      let start = 0;
      for (let i = chunk.indexOf('\\n'); i !== -1; i = chunk.indexOf('\\n', start)) {
        brProcessJsonLine(chunk.slice(start, i), out);
        start = i + 1;
      }
      carry = chunk.slice(start);
      if (carry.length > 11 * 1024 * 1024) { carry = ''; out.skippedOversizedLines++; }
    }
    if (carry) brProcessJsonLine(carry, out);
    return out;
  }
  const text = await file.text();
  const lines = text.split('\\n');
  for (const l of lines) brProcessJsonLine(l, out);
  return out;
}

function aggregateBrowserMetrics(transcripts, targetYear) {
  const { timeZone, getParts } = brCreateDatePartsExtractor();
  const nowParts = getParts(Date.now());
  const yearsSet = new Set();
  for (const [, parsed] of transcripts) {
    for (const ev of parsed.events) yearsSet.add(getParts(ev.tsMs).year);
  }
  const availableYears = [...yearsSet].sort((a, b) => b - a);
  const requestedYear = targetYear === 'all'
    ? 'all'
    : Number.isFinite(Number(targetYear))
      ? Number(targetYear)
      : (availableYears[0] || nowParts.year);

  let sessions = 0, userPrompts = 0, modelResponses = 0;
  let inputTokens = 0, cacheReadTokens = 0, outputTokens = 0, totalToolCalls = 0;
  let subagentSessions = 0;
  const hourlyPrompts = new Array(24).fill(0);
  const weekdayPrompts = new Array(7).fill(0);
  const monthlyTokens = new Array(12).fill(0);
  const monthlyPrompts = new Array(12).fill(0);
  const dailyMap = new Map();
  const toolCounts = new Map();
  const categoryCounts = new Map();
  let longestSession = null;

  for (const [, parsed] of transcripts) {
    const evs = requestedYear === 'all'
      ? parsed.events
      : parsed.events.filter(ev => getParts(ev.tsMs).year === requestedYear);
    if (!evs.length) continue;

    sessions++;
    let sPrompts = 0, sTokens = 0, minTs = Infinity, maxTs = -Infinity, hasSubagentCall = false;
    const sDates = new Set();
    for (const ev of evs) {
      if (ev.tsMs < minTs) minTs = ev.tsMs;
      if (ev.tsMs > maxTs) maxTs = ev.tsMs;
      const pt = getParts(ev.tsMs);
      sDates.add(pt.dateKey);
      const dayEntry = dailyMap.get(pt.dateKey) || { date: pt.dateKey, prompts: 0, tokens: 0, sessions: 0 };
      if (ev.type === 'USER_INPUT' || ev.source === 'USER_EXPLICIT') {
        userPrompts++; sPrompts++;
        hourlyPrompts[pt.hour]++; weekdayPrompts[pt.weekday]++; monthlyPrompts[pt.month - 1]++;
        dayEntry.prompts++;
      }
      if (ev.type === 'PLANNER_RESPONSE' || ev.source === 'MODEL') modelResponses++;
      const evTok = ev.inputTokens + ev.cacheReadTokens + ev.outputTokens;
      inputTokens += ev.inputTokens; cacheReadTokens += ev.cacheReadTokens; outputTokens += ev.outputTokens;
      sTokens += evTok; monthlyTokens[pt.month - 1] += evTok; dayEntry.tokens += evTok;
      for (const tn of ev.toolNames) {
        totalToolCalls++;
        if (tn === 'invoke_subagent' || tn === 'swarm' || tn === 'define_subagent') hasSubagentCall = true;
        toolCounts.set(tn, (toolCounts.get(tn) || 0) + 1);
        const cat = BROWSER_TOOL_CATS.get(tn) || 'MCP & Other';
        categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
      }
      dailyMap.set(pt.dateKey, dayEntry);
    }
    if (hasSubagentCall) subagentSessions++;
    for (const dk of sDates) { const e = dailyMap.get(dk); if (e) e.sessions++; }
    const durationMinutes = Number.isFinite(minTs) && Number.isFinite(maxTs) && maxTs >= minTs ? Math.round((maxTs - minTs) / 60_000) : 0;
    if (!longestSession || evs.length > longestSession.steps || (evs.length === longestSession.steps && sTokens > longestSession.tokens)) {
      longestSession = { steps: evs.length, prompts: sPrompts, tokens: sTokens, durationMinutes, project: null };
    }
  }

  const totalTokens = inputTokens + cacheReadTokens + outputTokens;
  const cacheDenom = inputTokens + cacheReadTokens;
  const cacheHitRate = cacheDenom > 0 ? Math.round((cacheReadTokens / cacheDenom) * 1000) / 10 : 0;
  const sortedDates = [...dailyMap.keys()].sort();
  const { longestStreak, currentStreak } = brComputeStreaks(sortedDates, nowParts.dateKey);
  let busiestDay = null;
  for (const entry of dailyMap.values()) {
    if (!busiestDay || entry.tokens > busiestDay.tokens || (entry.tokens === busiestDay.tokens && entry.prompts > busiestDay.prompts)) {
      busiestDay = { ...entry };
    }
  }
  let peakHour = 0; for (let h = 1; h < 24; h++) if (hourlyPrompts[h] > hourlyPrompts[peakHour]) peakHour = h;
  let peakWd = 0; for (let d = 1; d < 7; d++) if (weekdayPrompts[d] > weekdayPrompts[peakWd]) peakWd = d;
  const topTools = [...toolCounts.entries()].map(([name, count]) => ({ name, count, category: BROWSER_TOOL_CATS.get(name) || 'MCP & Other' })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 10);
  const toolCategories = [...categoryCounts.entries()].map(([category, count]) => ({ category, count, percentage: totalToolCalls > 0 ? Math.round((count / totalToolCalls) * 1000) / 10 : 0 })).sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
  const aura = brComputeAura({ totalPrompts: userPrompts, totalTokens, cacheHitRate, subagentSessions, maxNestingDepth: subagentSessions > 0 ? 1 : 0, hourlyPrompts, categoryCounts, totalToolCalls });

  return {
    schemaVersion: 1,
    year: requestedYear,
    availableYears,
    timeZone,
    redactedProjects: false,
    browserImported: true,
    totals: {
      sessions, userPrompts, modelResponses, inputTokens, cacheReadTokens, outputTokens, totalTokens,
      cacheHitRate, totalToolCalls, subagentSessions, maxNestingDepth: subagentSessions > 0 ? 1 : 0,
    },
    topProjects: [],
    topTools,
    toolCategories,
    activity: {
      activeDays: sortedDates.length, longestStreak, currentStreak, peakHour, peakWeekday: BROWSER_WEEKDAYS[peakWd], busiestDay,
      hourlyPrompts,
      weekdayPrompts: BROWSER_WEEKDAYS.map((day, idx) => ({ day, prompts: weekdayPrompts[idx] })),
      monthly: BROWSER_MONTHS.map((month, idx) => ({ month, prompts: monthlyPrompts[idx], tokens: monthlyTokens[idx] })),
      dailyHeatmap: sortedDates.map(d => dailyMap.get(d)),
    },
    marathon: longestSession,
    aura,
    sourceStatus: { dataFound: sessions > 0, sqliteAvailable: false, transcriptFilesScanned: transcripts.size, malformedLines: 0, skippedOversizedLines: 0 },
  };
}

async function collectFromDirectoryHandle(rootHandle) {
  const entries = [];
  const tryConvDir = async (convDirHandle, convId) => {
    try {
      const sysDir = await convDirHandle.getDirectoryHandle('.system_generated');
      const logsDir = await sysDir.getDirectoryHandle('logs');
      const fh = await logsDir.getFileHandle('transcript.jsonl');
      entries.push({ conversationId: convId, file: await fh.getFile() });
    } catch {}
  };
  try {
    const fh = await rootHandle.getFileHandle('transcript.jsonl');
    entries.push({ conversationId: rootHandle.name || 'session', file: await fh.getFile() });
    return entries;
  } catch {}
  try {
    const logsDir = await rootHandle.getDirectoryHandle('logs');
    const fh = await logsDir.getFileHandle('transcript.jsonl');
    entries.push({ conversationId: rootHandle.name || 'session', file: await fh.getFile() });
    return entries;
  } catch {}

  let brainDir = null;
  try { brainDir = await rootHandle.getDirectoryHandle('brain'); } catch {}
  if (brainDir) {
    for await (const [name, handle] of brainDir.entries()) {
      if (handle.kind === 'directory' && /^[a-zA-Z0-9._-]+$/.test(name)) await tryConvDir(handle, name);
    }
    return entries;
  }

  for await (const [name, handle] of rootHandle.entries()) {
    if (handle.kind !== 'directory') continue;
    if (name === '.system_generated') {
      try {
        const logsDir = await handle.getDirectoryHandle('logs');
        const fh = await logsDir.getFileHandle('transcript.jsonl');
        entries.push({ conversationId: rootHandle.name || 'session', file: await fh.getFile() });
      } catch {}
    } else if (/^[a-zA-Z0-9._-]+$/.test(name)) {
      await tryConvDir(handle, name);
    }
  }
  return entries;
}

function collectFromFileList(fileList) {
  const entries = [];
  for (const f of fileList) {
    const rel = String(f.webkitRelativePath || f.name || '').replace(/\\\\/g, '/');
    if (rel === 'transcript.jsonl' || rel.endsWith('/logs/transcript.jsonl') || rel.endsWith('/transcript.jsonl')) {
      if (rel.endsWith('transcript_full.jsonl')) continue;
      const parts = rel.split('/');
      const convId = parts.length >= 4 ? parts[parts.length - 4] : (parts[0] || 'session-' + entries.length);
      entries.push({ conversationId: convId + '#' + entries.length, file: f });
    }
  }
  return entries;
}

async function collectFromDropItems(items) {
  const entries = [];
  const readDir = (dirReader) => new Promise(resolve => {
    const all = [];
    const step = () => dirReader.readEntries(batch => {
      if (!batch.length) resolve(all);
      else { all.push(...batch); step(); }
    }, () => resolve(all));
    step();
  });
  const getFile = (fileEntry) => new Promise(resolve => fileEntry.file(resolve, () => resolve(null)));
  const walk = async (entry, depth) => {
    if (!entry || depth > 5) return;
    if (entry.isFile) {
      if (entry.name === 'transcript.jsonl') {
        const f = await getFile(entry);
        if (f) {
          const p = String(entry.fullPath || '').split('/').filter(Boolean);
          const convId = p.length >= 4 ? p[p.length - 4] : ('session-' + entries.length);
          entries.push({ conversationId: convId + '#' + entries.length, file: f });
        }
      }
      return;
    }
    if (entry.isDirectory) {
      const nm = entry.name;
      // Only descend into relevant Antigravity log directories to keep scanning instant
      if (depth === 1 && nm !== 'brain' && nm !== '.system_generated' && nm !== 'logs' && !/^[a-f0-9-]{8,}|^[a-zA-Z0-9._-]+$/.test(nm)) return;
      if (nm === 'node_modules' || nm === '.git' || nm === 'scratch' || nm === 'temp_media_dir' || nm === 'browser_recordings') return;
      const children = await readDir(entry.createReader());
      for (const ch of children) {
        if (ch.isDirectory && nm === '.system_generated' && ch.name !== 'logs') continue;
        if (ch.isFile && ch.name !== 'transcript.jsonl') continue;
        await walk(ch, depth + 1);
      }
    }
  };
  for (const item of items) {
    if (typeof item.webkitGetAsEntry === 'function') {
      const e = item.webkitGetAsEntry();
      if (e) await walk(e, 0);
    } else if (item.kind === 'file') {
      const f = item.getAsFile();
      if (f && f.name === 'transcript.jsonl') entries.push({ conversationId: 'session-' + entries.length, file: f });
    }
  }
  return entries;
}

async function runBrowserTranscriptScan(fileEntries, onProgress) {
  const transcripts = new Map();
  let done = 0;
  const concurrency = 6;
  let cursor = 0;
  const worker = async () => {
    while (cursor < fileEntries.length) {
      const item = fileEntries[cursor++];
      try {
        const parsed = await parseBrowserTranscriptFile(item.file);
        transcripts.set(item.conversationId, parsed);
      } catch {}
      done++;
      if (onProgress && (done % 10 === 0 || done === fileEntries.length)) {
        onProgress(done, fileEntries.length);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, fileEntries.length) }, () => worker()));
  return transcripts;
}
`;
}
