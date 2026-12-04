#!/usr/bin/env node
/**
 * Encode CDP-captured PNG frames into an X-optimized Full HD 60fps MP4,
 * a 960px palette-optimized GIF, and QA keyframe thumbnails.
 *
 * Usage:
 *   node .agents/skills/create-promo-video/scripts/encode.mjs \
 *     --in /path/to/work-dir \
 *     --out /path/to/output-dir \
 *     --name leve-ui-promo \
 *     [--gif-fps 18] \
 *     [--hold-outro 2.6]
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key.startsWith('--')) {
      const name = key.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[name] = 'true';
      } else {
        args[name] = next;
        i++;
      }
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const inDir = args.in ? path.resolve(args.in) : null;
const outDir = args.out ? path.resolve(args.out) : inDir;
const baseName = args.name || 'leve-ui-promo';
const gifFps = Number(args['gif-fps'] || 18);
const holdOutro = Number(args['hold-outro'] || 2.6);

if (!inDir) {
  console.error(
    'Usage: node encode.mjs --in <work-dir> [--out <output-dir>] [--name leve-ui-promo] [--gif-fps 18] [--hold-outro 2.6]',
  );
  process.exit(1);
}

const manifestPath = path.join(inDir, 'frames.json');
const { frames, recordStartSec, recordEndSec } = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

if (!frames || frames.length < 5) {
  throw new Error(`Too few frames in ${manifestPath}: ${frames?.length ?? 0}`);
}

fs.mkdirSync(outDir, { recursive: true });

const escapeConcatPath = (filePath) => filePath.replace(/\\/g, '/').replace(/'/g, "'\\''");

const concatPath = path.join(inDir, 'frames.txt');
const lines = [];
for (let i = 0; i < frames.length; i++) {
  const cur = frames[i];
  const nextTs = i < frames.length - 1 ? frames[i + 1].ts : cur.ts + holdOutro;
  let dur = nextTs - cur.ts;
  if (!Number.isFinite(dur) || dur <= 0.004) dur = 0.016;
  if (i === frames.length - 1) {
    const elapsedByFrames = frames[frames.length - 1].ts - frames[0].ts;
    const targetTotal = recordEndSec - recordStartSec;
    dur = Math.max(holdOutro, Math.min(3.6, targetTotal - elapsedByFrames));
  }
  lines.push(`file '${escapeConcatPath(cur.file)}'`);
  lines.push(`duration ${dur.toFixed(4)}`);
}
lines.push(`file '${escapeConcatPath(frames[frames.length - 1].file)}'`);
fs.writeFileSync(concatPath, `${lines.join('\n')}\n`);

const mp4Path = path.join(outDir, `${baseName}.mp4`);
const gifPath = path.join(outDir, `${baseName}.gif`);
const palettePath = path.join(inDir, 'palette.png');

console.log(`Encoding Full HD 60fps MP4 -> ${mp4Path}`);
execFileSync(
  'ffmpeg',
  [
    '-y',
    '-loglevel',
    'warning',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    concatPath,
    '-vf',
    'fps=60,scale=1920:1080:flags=lanczos,format=yuv420p',
    '-c:v',
    'libx264',
    '-profile:v',
    'high',
    '-level',
    '4.2',
    '-crf',
    '17',
    '-preset',
    'slow',
    '-movflags',
    '+faststart',
    mp4Path,
  ],
  { stdio: 'inherit' },
);

console.log(`Generating 960px GIF (${gifFps}fps) -> ${gifPath}`);
execFileSync(
  'ffmpeg',
  [
    '-y',
    '-loglevel',
    'warning',
    '-i',
    mp4Path,
    '-vf',
    `fps=${gifFps},scale=960:-1:flags=lanczos,palettegen=stats_mode=diff`,
    '-frames:v',
    '1',
    '-update',
    '1',
    palettePath,
  ],
  { stdio: 'inherit' },
);

execFileSync(
  'ffmpeg',
  [
    '-y',
    '-loglevel',
    'warning',
    '-i',
    mp4Path,
    '-i',
    palettePath,
    '-lavfi',
    `fps=${gifFps},scale=960:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=sierra2_4a`,
    gifPath,
  ],
  { stdio: 'inherit' },
);

const qaDir = path.join(inDir, 'qa');
fs.rmSync(qaDir, { recursive: true, force: true });
fs.mkdirSync(qaDir, { recursive: true });

const durationSec = Number(
  execFileSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      mp4Path,
    ],
    { encoding: 'utf8' },
  ).trim(),
);

// Extract 6 evenly spaced QA thumbnails across the video
const sampleCount = 6;
for (let i = 0; i < sampleCount; i++) {
  const t = Number(((durationSec * (i + 0.5)) / sampleCount).toFixed(2));
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-ss',
      String(t),
      '-i',
      mp4Path,
      '-frames:v',
      '1',
      '-vf',
      'scale=1280:720',
      path.join(qaDir, `qa_${i + 1}_${String(t).replace('.', '_')}s.png`),
    ],
    { stdio: 'ignore' },
  );
}

const mp4Size = (fs.statSync(mp4Path).size / 1024 / 1024).toFixed(2);
const gifSize = (fs.statSync(gifPath).size / 1024 / 1024).toFixed(2);
console.log(
  `Done (${durationSec.toFixed(2)}s)! MP4: ${mp4Path} (${mp4Size} MB), GIF: ${gifPath} (${gifSize} MB), QA: ${qaDir}`,
);
