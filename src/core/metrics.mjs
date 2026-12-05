import { createProjectRedactor } from './sanitize.mjs';

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const TOOL_CATEGORY_MAP = new Map([
  // Editing
  ['edit_file', 'Editing'],
  ['replace_file_content', 'Editing'],
  ['multi_replace_file_content', 'Editing'],
  ['write_file', 'Editing'],
  ['write_to_file', 'Editing'],
  // Reading & Search
  ['read_file', 'Reading & Search'],
  ['view_file', 'Reading & Search'],
  ['view_file_outline', 'Reading & Search'],
  ['view_code_item', 'Reading & Search'],
  ['grep_search', 'Reading & Search'],
  ['find_by_name', 'Reading & Search'],
  ['list_dir', 'Reading & Search'],
  ['search_web', 'Reading & Search'],
  ['read_resource', 'Reading & Search'],
  ['list_resources', 'Reading & Search'],
  // Terminal
  ['run_command', 'Terminal'],
  ['command_status', 'Terminal'],
  ['send_command_input', 'Terminal'],
  ['manage_task', 'Terminal'],
  // Agents & Workflows
  ['invoke_subagent', 'Agents & Workflows'],
  ['define_subagent', 'Agents & Workflows'],
  ['manage_subagents', 'Agents & Workflows'],
  ['send_message', 'Agents & Workflows'],
  ['swarm', 'Agents & Workflows'],
  ['run_workflow', 'Agents & Workflows'],
  // Browser & UI
  ['browser', 'Browser & UI'],
  ['click', 'Browser & UI'],
  ['navigate_page', 'Browser & UI'],
  ['new_page', 'Browser & UI'],
  ['take_screenshot', 'Browser & UI'],
  ['take_snapshot', 'Browser & UI'],
  ['evaluate_script', 'Browser & UI'],
]);

/**
 * Resolves a valid IANA time zone, falling back to system/UTC if invalid.
 * @param {string | undefined} requestedTz
 * @returns {string}
 */
export function resolveTimeZone(requestedTz) {
  const candidates = [
    requestedTz,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    'UTC',
  ];
  for (const tz of candidates) {
    if (!tz) continue;
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: tz });
      return tz;
    } catch {
      // Try next candidate
    }
  }
  return 'UTC';
}

/**
 * Creates a reusable local date-parts extractor for a target time zone.
 * @param {string} timeZone
 */
function createDatePartsExtractor(timeZone) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  // Cache local UTC offset per 15-minute bucket (modern IANA DST shifts align to 15m/30m/60m boundaries)
  const offsetBucketCache = new Map();
  const getOffsetMs = (ms) => {
    const bucket = Math.floor(ms / 900_000);
    let offsetMs = offsetBucketCache.get(bucket);
    if (offsetMs !== undefined) return offsetMs;

    const sampleMs = bucket * 900_000;
    const parts = dtf.formatToParts(new Date(sampleMs));
    let year = 0, month = 1, day = 1, hour = 0, minute = 0;
    for (const part of parts) {
      if (part.type === 'year') year = Number(part.value);
      else if (part.type === 'month') month = Number(part.value);
      else if (part.type === 'day') day = Number(part.value);
      else if (part.type === 'hour') hour = Number(part.value) % 24;
      else if (part.type === 'minute') minute = Number(part.value);
    }
    offsetMs = Date.UTC(year, month - 1, day, hour, minute) - sampleMs;
    if (offsetBucketCache.size > 4096) offsetBucketCache.clear();
    offsetBucketCache.set(bucket, offsetMs);
    return offsetMs;
  };

  return (ms) => {
    const d = new Date(ms + getOffsetMs(ms));
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    const hour = d.getUTCHours();
    const weekday = d.getUTCDay();
    const mm = month < 10 ? '0' + month : String(month);
    const dd = day < 10 ? '0' + day : String(day);
    return {
      year,
      month,
      day,
      hour,
      weekday,
      dateKey: `${year}-${mm}-${dd}`,
    };
  };
}

/**
 * Classifies an Antigravity tool name into a high-level category.
 * @param {string} toolName
 * @returns {string}
 */
export function classifyTool(toolName) {
  return TOOL_CATEGORY_MAP.get(toolName) ?? 'MCP & Other';
}

/**
 * Converts a YYYY-MM-DD key into an integer UTC day number for DST-safe streak math.
 * @param {string} dateKey
 * @returns {number}
 */
function dateKeyToDayNumber(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

/**
 * Computes longest and latest consecutive active-day streaks.
 * @param {string[]} sortedDateKeys
 * @param {string} referenceDateKey
 * @returns {{ longestStreak: number, currentStreak: number }}
 */
export function computeStreaks(sortedDateKeys, referenceDateKey) {
  if (sortedDateKeys.length === 0) {
    return { longestStreak: 0, currentStreak: 0 };
  }

  let longest = 1;
  let run = 1;

  for (let i = 1; i < sortedDateKeys.length; i += 1) {
    const prevDay = dateKeyToDayNumber(sortedDateKeys[i - 1]);
    const currDay = dateKeyToDayNumber(sortedDateKeys[i]);
    if (currDay - prevDay === 1) {
      run += 1;
      if (run > longest) longest = run;
    } else if (currDay > prevDay) {
      run = 1;
    }
  }

  const latestKey = sortedDateKeys[sortedDateKeys.length - 1];
  const diffFromRef = dateKeyToDayNumber(referenceDateKey) - dateKeyToDayNumber(latestKey);
  const currentStreak = diffFromRef <= 1 ? run : 0;

  return { longestStreak: longest, currentStreak };
}

/**
 * Derives a deterministic "Coding Aura" persona from aggregated metrics.
 * @param {{
 *   totalPrompts: number,
 *   totalTokens: number,
 *   cacheHitRate: number,
 *   subagentSessions: number,
 *   maxNestingDepth: number,
 *   hourlyPrompts: number[],
 *   categoryCounts: Map<string, number>,
 *   totalToolCalls: number
 * }} summary
 */
export function computeCodingAura(summary) {
  const {
    totalPrompts,
    totalTokens,
    cacheHitRate,
    subagentSessions,
    maxNestingDepth,
    hourlyPrompts,
    categoryCounts,
    totalToolCalls,
  } = summary;

  if (totalPrompts === 0 && totalTokens === 0 && totalToolCalls === 0) {
    return {
      id: 'blank-canvas',
      name: 'The Blank Canvas',
      subtitle: 'Ready for your first prompt in Antigravity',
      reason: 'No recorded activity found for this period.',
    };
  }

  const nightPrompts =
    hourlyPrompts[22] + hourlyPrompts[23] + hourlyPrompts[0] + hourlyPrompts[1] + hourlyPrompts[2] + hourlyPrompts[3] + hourlyPrompts[4];
  const morningPrompts =
    hourlyPrompts[5] + hourlyPrompts[6] + hourlyPrompts[7] + hourlyPrompts[8] + hourlyPrompts[9];

  const promptDenom = Math.max(1, totalPrompts);
  const toolDenom = Math.max(1, totalToolCalls);
  const terminalRatio = (categoryCounts.get('Terminal') ?? 0) / toolDenom;
  const editingRatio = (categoryCounts.get('Editing') ?? 0) / toolDenom;

  if (subagentSessions >= 10 || maxNestingDepth >= 2) {
    return {
      id: 'swarm-conductor',
      name: 'The Swarm Conductor',
      subtitle: 'Orchestrating parallel agents like a symphony',
      reason: `${subagentSessions} subagent runs with depth up to ${maxNestingDepth}.`,
    };
  }

  if (nightPrompts / promptDenom >= 0.35 && totalPrompts >= 5) {
    return {
      id: 'night-owl',
      name: 'The Midnight Compiler',
      subtitle: 'Peak creativity strikes after 10 PM',
      reason: `${Math.round((nightPrompts / promptDenom) * 100)}% of prompts fired late at night.`,
    };
  }

  if (morningPrompts / promptDenom >= 0.3 && totalPrompts >= 5) {
    return {
      id: 'dawn-architect',
      name: 'The Dawn Architect',
      subtitle: 'Shipping clean code before noon',
      reason: `${Math.round((morningPrompts / promptDenom) * 100)}% of prompts started in early morning hours.`,
    };
  }

  if (cacheHitRate >= 75 && totalTokens >= 1_000_000) {
    return {
      id: 'cache-whisperer',
      name: 'The Context Whisperer',
      subtitle: 'Deep, focused sessions with massive context reuse',
      reason: `${cacheHitRate}% cache hit efficiency across long-running threads.`,
    };
  }

  if (terminalRatio >= 0.25 && totalToolCalls >= 10) {
    return {
      id: 'terminal-tactician',
      name: 'The Terminal Tactician',
      subtitle: 'Build, test, verify — straight from the shell',
      reason: `${Math.round(terminalRatio * 100)}% of all tool calls ran terminal commands.`,
    };
  }

  if (editingRatio >= 0.32 && totalToolCalls >= 10) {
    return {
      id: 'precision-builder',
      name: 'The Precision Builder',
      subtitle: 'Turning ideas directly into shipped files',
      reason: `${Math.round(editingRatio * 100)}% of tool calls created or edited code.`,
    };
  }

  return {
    id: 'deep-explorer',
    name: 'The Deep Explorer',
    subtitle: 'Curious, methodical, and thorough across codebases',
    reason: 'Balanced exploration, planning, and implementation across sessions.',
  };
}

/**
 * Aggregates parsed DB metadata and streamed transcript events into a safe Wrapped payload.
 * @param {{
 *   dbConversations: Map<string, any>,
 *   transcripts: Map<string, { events: any[], malformedLines: number, skippedOversizedLines: number }>,
 *   year?: number | 'all',
 *   timeZone?: string,
 *   redactProjects?: boolean,
 *   nowMs?: number
 * }} input
 */
export function aggregateWrappedMetrics(input) {
  const timeZone = resolveTimeZone(input.timeZone);
  const getParts = createDatePartsExtractor(timeZone);
  const nowParts = getParts(input.nowMs ?? Date.now());
  const requestedYear = input.year === 'all' ? 'all' : Number.isFinite(Number(input.year)) ? Number(input.year) : nowParts.year;

  const redactProject = createProjectRedactor(Boolean(input.redactProjects));
  const yearsSet = new Set();

  // First pass: collect all available years across transcripts and DB metadata
  for (const [, parsed] of input.transcripts) {
    for (const ev of parsed.events) {
      yearsSet.add(getParts(ev.tsMs).year);
    }
  }
  for (const [, conv] of input.dbConversations) {
    const refMs = conv.lastUserInputMs ?? conv.lastModifiedMs;
    if (refMs !== null) {
      yearsSet.add(getParts(refMs).year);
    }
  }

  const availableYears = [...yearsSet].sort((a, b) => b - a);

  let sessions = 0;
  let userPrompts = 0;
  let modelResponses = 0;
  let inputTokens = 0;
  let cacheReadTokens = 0;
  let outputTokens = 0;
  let totalToolCalls = 0;
  let subagentSessions = 0;
  let maxNestingDepth = 0;

  const hourlyPrompts = new Array(24).fill(0);
  const weekdayPrompts = new Array(7).fill(0);
  const monthlyTokens = new Array(12).fill(0);
  const monthlyPrompts = new Array(12).fill(0);
  const dailyMap = new Map(); // dateKey -> { prompts, tokens, sessions }
  const toolCounts = new Map();
  const categoryCounts = new Map();
  const projectMap = new Map(); // redactedName -> { name, sessions, prompts, tokens }

  let longestSession = null;

  const allConversationIds = new Set([
    ...input.transcripts.keys(),
    ...input.dbConversations.keys(),
  ]);

  for (const convId of allConversationIds) {
    const dbMeta = input.dbConversations.get(convId);
    const transcript = input.transcripts.get(convId);
    const events = transcript?.events ?? [];

    const matchingEvents =
      requestedYear === 'all'
        ? events
        : events.filter((ev) => getParts(ev.tsMs).year === requestedYear);

    const dbRefMs = dbMeta ? (dbMeta.lastUserInputMs ?? dbMeta.lastModifiedMs) : null;
    const dbMatchesYear =
      dbRefMs !== null && (requestedYear === 'all' || getParts(dbRefMs).year === requestedYear);

    // Include session if it has events in the requested year, OR if transcript is absent and DB timestamp matches
    const hasActivityInPeriod = matchingEvents.length > 0 || (events.length === 0 && dbMatchesYear);
    if (!hasActivityInPeriod) continue;

    sessions += 1;
    if (dbMeta) {
      if (dbMeta.parentConversationId || dbMeta.nestingDepth > 0) {
        subagentSessions += 1;
      }
      if (dbMeta.nestingDepth > maxNestingDepth) {
        maxNestingDepth = dbMeta.nestingDepth;
      }
    }

    let sessionPrompts = 0;
    let sessionTokens = 0;
    let sessionSteps = matchingEvents.length || (dbMeta?.stepCount ?? 0);
    let minTs = Infinity;
    let maxTs = -Infinity;
    const sessionDates = new Set();

    for (const ev of matchingEvents) {
      if (ev.tsMs < minTs) minTs = ev.tsMs;
      if (ev.tsMs > maxTs) maxTs = ev.tsMs;

      const parts = getParts(ev.tsMs);
      sessionDates.add(parts.dateKey);

      const dayEntry = dailyMap.get(parts.dateKey) ?? { date: parts.dateKey, prompts: 0, tokens: 0, sessions: 0 };

      if (ev.type === 'USER_INPUT' || ev.source === 'USER_EXPLICIT') {
        userPrompts += 1;
        sessionPrompts += 1;
        hourlyPrompts[parts.hour] += 1;
        weekdayPrompts[parts.weekday] += 1;
        monthlyPrompts[parts.month - 1] += 1;
        dayEntry.prompts += 1;
      }

      if (ev.type === 'PLANNER_RESPONSE' || ev.source === 'MODEL') {
        modelResponses += 1;
      }

      const evTokens = ev.inputTokens + ev.cacheReadTokens + ev.outputTokens;
      inputTokens += ev.inputTokens;
      cacheReadTokens += ev.cacheReadTokens;
      outputTokens += ev.outputTokens;
      sessionTokens += evTokens;
      monthlyTokens[parts.month - 1] += evTokens;
      dayEntry.tokens += evTokens;

      for (const toolName of ev.toolNames) {
        totalToolCalls += 1;
        toolCounts.set(toolName, (toolCounts.get(toolName) ?? 0) + 1);
        const cat = classifyTool(toolName);
        categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1);
      }

      dailyMap.set(parts.dateKey, dayEntry);
    }

    if (sessionDates.size === 0 && dbRefMs !== null) {
      const parts = getParts(dbRefMs);
      sessionDates.add(parts.dateKey);
      if (!dailyMap.has(parts.dateKey)) {
        dailyMap.set(parts.dateKey, { date: parts.dateKey, prompts: 0, tokens: 0, sessions: 0 });
      }
    }

    for (const dKey of sessionDates) {
      const entry = dailyMap.get(dKey);
      if (entry) entry.sessions += 1;
    }

    const durationMinutes =
      Number.isFinite(minTs) && Number.isFinite(maxTs) && maxTs >= minTs
        ? Math.round((maxTs - minTs) / 60_000)
        : 0;

    const projectNames = (dbMeta?.projects ?? []).map((p) => redactProject(p));
    for (const projName of projectNames) {
      const pEntry = projectMap.get(projName) ?? {
        name: projName,
        sessions: 0,
        prompts: 0,
        tokens: 0,
      };
      pEntry.sessions += 1;
      pEntry.prompts += sessionPrompts;
      pEntry.tokens += sessionTokens;
      projectMap.set(projName, pEntry);
    }

    if (
      !longestSession ||
      sessionSteps > longestSession.steps ||
      (sessionSteps === longestSession.steps && sessionTokens > longestSession.tokens)
    ) {
      longestSession = {
        steps: sessionSteps,
        prompts: sessionPrompts,
        tokens: sessionTokens,
        durationMinutes,
        project: projectNames[0] ?? null,
      };
    }
  }

  const totalTokens = inputTokens + cacheReadTokens + outputTokens;
  const cacheDenominator = inputTokens + cacheReadTokens;
  const cacheHitRate =
    cacheDenominator > 0 ? Math.round((cacheReadTokens / cacheDenominator) * 1000) / 10 : 0;

  const sortedDates = [...dailyMap.keys()].sort();
  const { longestStreak, currentStreak } = computeStreaks(sortedDates, nowParts.dateKey);

  let busiestDay = null;
  for (const entry of dailyMap.values()) {
    if (
      !busiestDay ||
      entry.tokens > busiestDay.tokens ||
      (entry.tokens === busiestDay.tokens && entry.prompts > busiestDay.prompts)
    ) {
      busiestDay = { ...entry };
    }
  }

  let peakHour = 0;
  for (let h = 1; h < 24; h += 1) {
    if (hourlyPrompts[h] > hourlyPrompts[peakHour]) peakHour = h;
  }

  let peakWeekdayIdx = 0;
  for (let d = 1; d < 7; d += 1) {
    if (weekdayPrompts[d] > weekdayPrompts[peakWeekdayIdx]) peakWeekdayIdx = d;
  }

  const topProjects = [...projectMap.values()]
    .sort((a, b) => b.sessions - a.sessions || b.tokens - a.tokens || a.name.localeCompare(b.name))
    .slice(0, 6);

  const topTools = [...toolCounts.entries()]
    .map(([name, count]) => ({ name, count, category: classifyTool(name) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 10);

  const toolCategories = [...categoryCounts.entries()]
    .map(([category, count]) => ({
      category,
      count,
      percentage: totalToolCalls > 0 ? Math.round((count / totalToolCalls) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));

  const aura = computeCodingAura({
    totalPrompts: userPrompts,
    totalTokens,
    cacheHitRate,
    subagentSessions,
    maxNestingDepth,
    hourlyPrompts,
    categoryCounts,
    totalToolCalls,
  });

  return {
    schemaVersion: 1,
    year: requestedYear,
    availableYears,
    timeZone,
    redactedProjects: Boolean(input.redactProjects),
    totals: {
      sessions,
      userPrompts,
      modelResponses,
      inputTokens,
      cacheReadTokens,
      outputTokens,
      totalTokens,
      cacheHitRate,
      totalToolCalls,
      subagentSessions,
      maxNestingDepth,
    },
    topProjects,
    topTools,
    toolCategories,
    activity: {
      activeDays: sortedDates.length,
      longestStreak,
      currentStreak,
      peakHour,
      peakWeekday: WEEKDAY_NAMES[peakWeekdayIdx],
      busiestDay,
      hourlyPrompts,
      weekdayPrompts: WEEKDAY_NAMES.map((day, idx) => ({ day, prompts: weekdayPrompts[idx] })),
      monthly: MONTH_NAMES.map((month, idx) => ({
        month,
        prompts: monthlyPrompts[idx],
        tokens: monthlyTokens[idx],
      })),
      dailyHeatmap: sortedDates.map((d) => dailyMap.get(d)),
    },
    marathon: longestSession,
    aura,
  };
}
