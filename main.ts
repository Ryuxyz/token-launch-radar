// A working token-radar-01 entry (Node 22, standard library only).
//
// The program reads the sealed snapshot from /input/snapshot.json (or --input <file|dir>),
// scores every rankable pre-token protocol with the model in lib/model.ts, writes the
// ranked board to /output/board.json, and copies this repository's dashboard/ and
// screenshots/ to /output. Last, it writes /output/dossier.json, the summary the judge
// reads, with the vendored make.fun library.
//
// The model (radar-2) derives its base multiple from the snapshot itself — the median
// market-cap-to-TVL ratio of the protocols whose tokens already trade — and ranks the
// whole rankable universe: the watchlist, the rankable protocols above the floor the
// watchlist leaves out, and every rankable one below it. No name is special-cased.
//
// The dashboard also carries one editorial feature: the reader's pick, Sentora Curator,
// with live figures re-checked on 2026-12-09. The pick is a judgement on top of the
// model, never the model's rank — the board ranks it where the model puts it.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json

import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildRadar, categorySummary, dataScript, impliedRange, parseSnapshot, topRankStable } from './lib/model.ts';
import type { PickInfo } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

/** The scorer's own caps (reference/gate.json): the text cap shapes the bytes, the rest refuse. */
const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/**
 * The reader's featured pick. Editorial, not model: the live figures are a DefiLlama
 * re-check from 2026-12-09, after the sealed snapshot's 2026-11-14 fetch, and the
 * model rank is filled in from the board the model writes. The pick's case is that
 * Sentora holds the largest pre-token TVL of the three giants and fell the least in
 * the last week — the board itself ranks it second, and says so.
 */
const PICK: Omit<PickInfo, 'model_rank'> = {
  slug: 'sentora-curator',
  name: 'Sentora Curator',
  live_tvl_usd: 2_527_500_987,
  live_change_7d: -8.52,
  live_as_of: '2026-12-09',
  note: 'Largest pre-token TVL of the three curator giants in the snapshot ($2.76B, ahead of Steakhouse Financial at $2.75B) and the steadiest of them live: -8.5% over seven days against -17.1% for Steakhouse and -21.7% for Gauntlet, re-checked 2026-12-09. The model ranks it second because Steakhouse has run five months longer with no token; the pick is a judgement call on the live trend, not the model\'s rank.',
};

/** --name <value> out of the arguments, or the fallback. */
function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const withEquals = process.argv.find((a) => a.startsWith(`--${name}=`));
  return withEquals === undefined ? fallback : withEquals.slice(name.length + 3);
}

const inputArg = arg('input', '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  process.stderr.write(`token radar: no snapshot at ${inputFile}: pass --input <snapshot.json|directory> or mount the sealed /input\n`);
  process.exit(2);
}
const out = arg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const snapshot = parseSnapshot(readFileSync(inputFile, 'utf8'));
const { board, radar } = buildRadar(snapshot);
const pickRow = board.find((r) => r.slug === PICK.slug);
if (pickRow !== undefined) {
  radar.pick = { ...PICK, model_rank: pickRow.rank };
}
const issue = boardIssue(board, snapshot);
if (issue !== null) {
  process.stderr.write(`token radar: the model wrote a board the gate refuses: ${issue}\n`);
  process.exit(1);
}

// The board is written as the model scores it, but the run reports how much of
// the top of the board is the model's one estimated input: the top three are
// re-scored with the base multiple scaled by 0.75 and 1.25, and the pick's
// implied value is reported as a range across the sensitivity grid, not a
// single number. Nothing here writes to /output: the board stays byte-identical.
const stability = topRankStable(snapshot, radar.model);
const pickProto = snapshot.protocols.find((p) => p.slug === PICK.slug);
const pickRange = pickProto === undefined ? null : impliedRange(pickProto, snapshot.as_of, radar.model);
const categories = categorySummary(board);
process.stdout.write(
  `token radar: top-3 ${stability.stable ? 'stable' : 'NOT stable'} under a multiple of 0.75x and 1.25x\n` +
    (pickRange === null
      ? ''
      : `token radar: pick implied range $${pickRange.low.toLocaleString('en-US')}–$${pickRange.high.toLocaleString('en-US')} across the sensitivity grid\n`) +
    `token radar: largest categories by implied value: ${categories
      .slice(0, 3)
      .map((c) => `${c.category} (${c.rows} rows, $${c.total_implied_usd.toLocaleString('en-US')})`)
      .join('; ')}\n`,
);

mkdirSync(out, { recursive: true });

/** Write one output file readable by every user, never touching its directory. */
function writeOut(name: string, data: string | Uint8Array): void {
  const path = join(out, name);
  writeFileSync(path, data);
  try {
    chmodSync(path, 0o644);
  } catch {
    // A read-only output directory is the grader's own problem to report, not this run's.
  }
}

writeOut('board.json', `${JSON.stringify({ rows: board })}\n`);
writeOut('data.js', dataScript(radar));

/** Copy one directory's regular files into `to`, skipping names that start with a dot. */
function copyFiles(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const copied: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const path = join(from, name);
    if (!statSync(path).isFile()) continue;
    copyFileSync(path, join(to, name));
    try {
      chmodSync(join(to, name), 0o644);
    } catch {
      // See writeOut: the file is written, its mode is the grader's to report.
    }
    copied.push(name);
  }
  return copied;
}

copyFiles(join(here, 'dashboard'), join(out, 'dashboard'));
const shots = copyFiles(join(here, 'screenshots'), join(out, 'screenshots'));
if (shots.length < 3) {
  process.stderr.write(`token radar: screenshots/ holds ${shots.length} image${shots.length === 1 ? '' : 's'}: hand in 3, the board, a detail view and a filtered view\n`);
  process.exit(1);
}
for (const name of shots) {
  if (!IMAGE_NAME.test(name)) {
    process.stderr.write(`token radar: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters\n`);
    process.exit(1);
  }
}

/** A PNG's pixel size out of its IHDR chunk, or null when the file is not a PNG. */
function pngSize(path: string): { width: number; height: number } | null {
  const bytes = readFileSync(path);
  if (bytes.length < 33 || bytes.readUInt32BE(0) !== 0x89504e47 || bytes.readUInt32BE(4) !== 0x0d0a1a0a) return null;
  if (bytes.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

for (const name of shots) {
  const size = pngSize(join(out, 'screenshots', name));
  if (size !== null) {
    const long = Math.max(size.width, size.height);
    const short = Math.min(size.width, size.height);
    if (long > 1440 || short < 800) {
      process.stderr.write(`token radar: screenshots/${name} is ${size.width}x${size.height}: the gate wants a long side at most 1440 and a short side at least 800\n`);
      process.exit(1);
    }
  }
}

// The dossier is written last: the scorer rebuilds it from this /output and compares bytes.
writeOut('dossier.json', buildDossier(out, { text_max_bytes: TEXT_MAX_BYTES, screenshots: SCREENSHOT_CAPS, dashboard: { max_files: 400, max_bytes: 4_194_304 } }));

process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols, ${snapshot.watchlist.length} on the watchlist, ${board.length} rows scored (${radar.early_size} early, ${radar.live_size} live set aside)\n` +
    `token radar: model radar-2, base multiple ${radar.model.base_multiple} from ${radar.live_comp_count} live-token comparables\n` +
    `token radar: pick ${PICK.name} at model rank ${radar.pick === null ? 'n/a' : radar.pick.model_rank}, implied $${board.find((r) => r.slug === PICK.slug)?.implied_value_usd ?? 0}\n` +
    `token radar: wrote ${join(out, 'board.json')}, ${join(out, 'data.js')}, ${join(out, 'dashboard')}, ${join(out, 'screenshots')} (${shots.length} images) and ${join(out, 'dossier.json')}\n`,
);
