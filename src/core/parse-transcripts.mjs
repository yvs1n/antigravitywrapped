import fs from 'node:fs';
import readline from 'node:readline';
import { sanitizeLabel } from './sanitize.mjs';

const DEFAULT_MAX_LINE_BYTES = 10 * 1024 * 1024; // 10 MB per JSONL line safety cap
const DEFAULT_CONCURRENCY = 8;

/**
 * Safely converts a candidate counter to a non-negative finite integer.
 * @param {unknown} val
 * @returns {number}
 */
function toNonNegInt(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.floor(num);
}

/**
 * Extracts only safe numeric and categorical metadata from a single transcript JSONL file.
 * Explicitly ignores `content`, `thinking`, and `tool_calls[].args`.
 * @param {string} filePath
 * @param {{ maxLineBytes?: number }} [options]
 * @returns {Promise<{
 *   events: Array<{
 *     tsMs: number,
 *     type: string,
 *     source: string,
 *     inputTokens: number,
 *     cacheReadTokens: number,
 *     outputTokens: number,
 *     toolNames: string[]
 *   }>,
 *   malformedLines: number,
 *   skippedOversizedLines: number
 * }>}
 */
export async function parseTranscriptFile(filePath, options = {}) {
  const maxLineBytes = options.maxLineBytes ?? DEFAULT_MAX_LINE_BYTES;
  const events = [];
  let malformedLines = 0;
  let skippedOversizedLines = 0;

  const stream = fs.createReadStream(filePath, { encoding: 'utf8', highWaterMark: 64 * 1024 });
  const rl = readline.createInterface({
    input: stream,
    crlfDelay: Infinity,
  });

  try {
    for await (const line of rl) {
      if (!line || !line.trim()) continue;
      if (line.length > maxLineBytes || (line.length * 3 > maxLineBytes && Buffer.byteLength(line, 'utf8') > maxLineBytes)) {
        skippedOversizedLines += 1;
        continue;
      }

      let raw;
      try {
        raw = JSON.parse(line);
      } catch {
        malformedLines += 1;
        continue;
      }

      if (!raw || typeof raw !== 'object') {
        malformedLines += 1;
        continue;
      }

      const tsMs = typeof raw.created_at === 'string' ? Date.parse(raw.created_at) : NaN;
      if (!Number.isFinite(tsMs)) continue;

      const toolNames = [];
      if (Array.isArray(raw.tool_calls)) {
        for (const tc of raw.tool_calls) {
          if (!tc || typeof tc !== 'object') continue;
          const name = sanitizeLabel(tc.name ?? tc.tool_name, 64);
          if (name) toolNames.push(name);
        }
      }

      events.push({
        tsMs,
        type: sanitizeLabel(raw.type, 32) || 'UNKNOWN',
        source: sanitizeLabel(raw.source, 32) || 'UNKNOWN',
        inputTokens: toNonNegInt(raw.input_tokens),
        cacheReadTokens: toNonNegInt(raw.cache_read_tokens),
        outputTokens: toNonNegInt(raw.output_tokens),
        toolNames,
      });
    }
  } finally {
    rl.close();
    stream.destroy();
  }

  return { events, malformedLines, skippedOversizedLines };
}

/**
 * Streams and parses multiple transcript files with bounded concurrency.
 * @param {Array<{ conversationId: string, filePath: string }>} transcriptEntries
 * @param {{ concurrency?: number, maxLineBytes?: number }} [options]
 * @returns {Promise<{
 *   transcripts: Map<string, Awaited<ReturnType<typeof parseTranscriptFile>>>,
 *   malformedLines: number,
 *   skippedOversizedLines: number
 * }>}
 */
export async function parseAllTranscripts(transcriptEntries, options = {}) {
  const concurrency = Math.max(1, Math.min(32, options.concurrency ?? DEFAULT_CONCURRENCY));
  const transcripts = new Map();
  let malformedLines = 0;
  let skippedOversizedLines = 0;

  let cursor = 0;
  async function worker() {
    while (cursor < transcriptEntries.length) {
      const idx = cursor;
      cursor += 1;
      const entry = transcriptEntries[idx];
      try {
        const parsed = await parseTranscriptFile(entry.filePath, options);
        transcripts.set(entry.conversationId, parsed);
        malformedLines += parsed.malformedLines;
        skippedOversizedLines += parsed.skippedOversizedLines;
      } catch {
        // Ignore individual unreadable files without failing the entire wrap.
      }
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, transcriptEntries.length) }, () => worker());
  await Promise.all(workers);

  return { transcripts, malformedLines, skippedOversizedLines };
}
