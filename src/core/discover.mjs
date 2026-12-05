import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SAFE_CONVERSATION_ID_RE = /^[a-zA-Z0-9._-]+$/;

/**
 * Checks whether a path resolves strictly inside a canonical root directory.
 * Prevents symlink escapes and path-traversal attacks.
 * @param {string} rootRealPath
 * @param {string} targetPath
 * @returns {string | null} Resolved real path if safe, otherwise null.
 */
export function resolveInsideRoot(rootRealPath, targetPath) {
  try {
    const candidateReal = fs.realpathSync(targetPath);
    const rel = path.relative(rootRealPath, candidateReal);
    if (rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))) {
      return candidateReal;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Builds candidate Antigravity data directories across Windows, macOS, and Linux,
 * supporting custom environment overrides and standard install paths.
 * @param {{ dataDir?: string, env?: NodeJS.ProcessEnv, homeDir?: string, platform?: NodeJS.Platform }} [options]
 * @returns {string[]}
 */
export function getCandidateDataDirs(options = {}) {
  const env = options.env ?? process.env;
  const homeDir = options.homeDir ?? os.homedir();
  const platform = options.platform ?? process.platform;

  if (options.dataDir) {
    return [path.resolve(options.dataDir)];
  }

  const candidates = [];
  const pushUnique = (dir) => {
    if (!dir) return;
    const resolved = path.resolve(dir);
    if (!candidates.includes(resolved)) {
      candidates.push(resolved);
    }
  };

  if (env.ANTIGRAVITY_DATA_DIR) pushUnique(env.ANTIGRAVITY_DATA_DIR);
  if (env.ANTIGRAVITY_HOME) pushUnique(env.ANTIGRAVITY_HOME);
  if (env.GEMINI_HOME) pushUnique(path.join(env.GEMINI_HOME, 'antigravity'));

  // Standard cross-platform Antigravity location (~/.gemini/antigravity)
  if (homeDir) {
    pushUnique(path.join(homeDir, '.gemini', 'antigravity'));
  }

  if (platform === 'win32') {
    if (env.USERPROFILE) pushUnique(path.join(env.USERPROFILE, '.gemini', 'antigravity'));
    if (env.APPDATA) pushUnique(path.join(env.APPDATA, 'Antigravity', 'antigravity'));
    if (env.LOCALAPPDATA) pushUnique(path.join(env.LOCALAPPDATA, 'Antigravity', 'antigravity'));
  } else if (platform === 'darwin' && homeDir) {
    pushUnique(path.join(homeDir, 'Library', 'Application Support', 'Antigravity', 'antigravity'));
    pushUnique(path.join(homeDir, 'Library', 'Application Support', 'Gemini', 'antigravity'));
  } else if (homeDir) {
    const xdgConfig = env.XDG_CONFIG_HOME || path.join(homeDir, '.config');
    const xdgData = env.XDG_DATA_HOME || path.join(homeDir, '.local', 'share');
    pushUnique(path.join(xdgConfig, 'gemini', 'antigravity'));
    pushUnique(path.join(xdgData, 'gemini', 'antigravity'));
  }

  return candidates;
}

/**
 * Validates whether a directory looks like an Antigravity data root.
 * @param {string} dirPath
 * @returns {boolean}
 */
function hasAntigravityMarkers(dirPath) {
  try {
    const stat = fs.statSync(dirPath);
    if (!stat.isDirectory()) return false;
    return (
      fs.existsSync(path.join(dirPath, 'brain')) ||
      fs.existsSync(path.join(dirPath, 'conversation_summaries.db'))
    );
  } catch {
    return false;
  }
}

/**
 * Discovers the Antigravity data root and enumerates safe transcript and DB paths.
 * Returns only metadata paths verified to reside inside the canonical root.
 * @param {{ dataDir?: string, env?: NodeJS.ProcessEnv, homeDir?: string, platform?: NodeJS.Platform }} [options]
 * @returns {{
 *   found: boolean,
 *   rootLabel: string | null,
 *   dbPath: string | null,
 *   transcripts: Array<{ conversationId: string, filePath: string }>
 * }}
 */
export function discoverAntigravityData(options = {}) {
  const candidates = getCandidateDataDirs(options);

  let chosenRoot = null;
  for (const candidate of candidates) {
    if (hasAntigravityMarkers(candidate)) {
      chosenRoot = candidate;
      break;
    }
  }

  if (!chosenRoot) {
    return {
      found: false,
      rootLabel: null,
      dbPath: null,
      transcripts: [],
    };
  }

  const rootRealPath = fs.realpathSync(chosenRoot);
  const dbCandidate = path.join(rootRealPath, 'conversation_summaries.db');
  const dbPath = fs.existsSync(dbCandidate) ? resolveInsideRoot(rootRealPath, dbCandidate) : null;

  const transcripts = [];
  const brainCandidate = path.join(rootRealPath, 'brain');
  const brainDir = fs.existsSync(brainCandidate)
    ? resolveInsideRoot(rootRealPath, brainCandidate)
    : null;

  if (brainDir) {
    let entries = [];
    try {
      entries = fs.readdirSync(brainDir, { withFileTypes: true });
    } catch {
      entries = [];
    }

    for (const entry of entries) {
      if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
      if (!SAFE_CONVERSATION_ID_RE.test(entry.name)) continue;

      const transcriptCandidate = path.join(brainDir, entry.name, '.system_generated', 'logs', 'transcript.jsonl');
      const safeTranscriptPath = resolveInsideRoot(rootRealPath, transcriptCandidate);
      if (!safeTranscriptPath) continue;

      try {
        const st = fs.statSync(safeTranscriptPath);
        if (st.isFile()) {
          transcripts.push({
            conversationId: entry.name,
            filePath: safeTranscriptPath,
          });
        }
      } catch {
        // Skip unreadable entries gracefully.
      }
    }
  }

  return {
    found: true,
    rootLabel: path.basename(rootRealPath),
    dbPath,
    transcripts,
  };
}
