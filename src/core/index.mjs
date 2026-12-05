import { discoverAntigravityData } from './discover.mjs';
import { aggregateWrappedMetrics } from './metrics.mjs';
import { parseConversationDb } from './parse-db.mjs';
import { parseAllTranscripts } from './parse-transcripts.mjs';
import { assertNoSensitiveFields } from './sanitize.mjs';

/**
 * Scans local Antigravity DB + transcript files once so year/redaction re-aggregations avoid repeat disk I/O.
 * @param {{ dataDir?: string }} [options]
 */
export async function scanWrappedSource(options = {}) {
  const discovery = discoverAntigravityData({
    dataDir: options.dataDir,
  });

  if (!discovery.found) {
    return {
      found: false,
      dbAvailable: false,
      transcriptFilesScanned: 0,
      malformedLines: 0,
      skippedOversizedLines: 0,
      dbConversations: new Map(),
      transcripts: new Map(),
    };
  }

  const [dbResult, transcriptResult] = await Promise.all([
    parseConversationDb(discovery.dbPath),
    parseAllTranscripts(discovery.transcripts),
  ]);

  return {
    found: true,
    dbAvailable: dbResult.available,
    transcriptFilesScanned: discovery.transcripts.length,
    malformedLines: transcriptResult.malformedLines,
    skippedOversizedLines: transcriptResult.skippedOversizedLines,
    dbConversations: dbResult.conversations,
    transcripts: transcriptResult.transcripts,
  };
}

/**
 * Generates a complete, privacy-verified Antigravity Wrapped summary from local data or a pre-scanned source.
 * Performs zero network calls and never reads prompt/thinking/code text.
 *
 * @param {{
 *   year?: number | 'all',
 *   dataDir?: string,
 *   timeZone?: string,
 *   redactProjects?: boolean,
 *   nowMs?: number,
 *   preScanned?: Awaited<ReturnType<typeof scanWrappedSource>>
 * }} [options]
 */
export async function generateWrappedStats(options = {}) {
  const source = options.preScanned || (await scanWrappedSource({ dataDir: options.dataDir }));

  const metrics = aggregateWrappedMetrics({
    dbConversations: source.dbConversations,
    transcripts: source.transcripts,
    year: options.year,
    timeZone: options.timeZone,
    redactProjects: options.redactProjects,
    nowMs: options.nowMs,
  });

  const payload = {
    ...metrics,
    sourceStatus: {
      dataFound: Boolean(source.found),
      sqliteAvailable: Boolean(source.dbAvailable),
      transcriptFilesScanned: source.transcriptFilesScanned,
      malformedLines: source.malformedLines,
      skippedOversizedLines: source.skippedOversizedLines,
    },
  };

  assertNoSensitiveFields(payload);
  return payload;
}

export { discoverAntigravityData, getCandidateDataDirs } from './discover.mjs';
export { aggregateWrappedMetrics, classifyTool, computeCodingAura, computeStreaks } from './metrics.mjs';
export { extractProjectName, extractProjectNames, createProjectRedactor, assertNoSensitiveFields } from './sanitize.mjs';
