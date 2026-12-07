#!/usr/bin/env node
// Renders the portrait flyover reel from photographs already licensed in this repo.
// Not aerial footage: each shot is a still photo with a slow push, pull or drift.
import { execFileSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";

const OUT = process.argv[2] ?? "public/destinations-montage.mp4";
const W = 1080;
const H = 1440;
const FPS = 24;
const CLIP = 4.2;
const XFADE = 0.9;

// z0 + dz is the zoom at the end of the shot; dx / dy is the total drift in
// supersampled pixels (3x output), kept inside the slack created by z0.
// Every source is a real photograph already credited in src/data/imageCredits.ts.
const SHOTS = [
  { src: "public/stock-v3/taj-mahal.jpg", z0: 1.05, dz: 0.15, dx: 0, dy: -70, grade: "eq=contrast=1.16:brightness=-0.02:saturation=1.04" },
  { src: "public/stock-v3/golden-temple.jpg", z0: 1.24, dz: -0.16, dx: 40, dy: 0 },
  { src: "public/stock-v3/varanasi-ghats.jpg", z0: 1.12, dz: 0.05, dx: 160, dy: -40 },
  { src: "public/stock-v3/kedarnath-mandir.jpg", z0: 1.06, dz: 0.16, dx: -50, dy: -60 },
  { src: "public/stock-v3/manali-valley.jpg", z0: 1.22, dz: -0.14, dx: 60, dy: 50 },
  { src: "public/wonders/colosseum.jpg", z0: 1.06, dz: 0.16, dx: 0, dy: -60 },
  { src: "public/wonders/great-wall-of-china.jpg", z0: 1.12, dz: 0.06, dx: 150, dy: -50 },
  { src: "public/wonders/machu-picchu.jpg", z0: 1.23, dz: -0.15, dx: -130, dy: 40 },
  { src: "public/stock-v3/swiss-alps.jpg", z0: 1.06, dz: 0.16, dx: 50, dy: -60 },
  { src: "public/stock-v3/japan-fuji.jpg", z0: 1.12, dz: 0.05, dx: -150, dy: 30 },
];

const missing = SHOTS.filter((s) => !existsSync(s.src)).map((s) => s.src);
if (missing.length) {
  console.error(`missing source photos:\n  ${missing.join("\n  ")}`);
  process.exit(1);
}

const FRAMES = Math.round(CLIP * FPS);
const N = FRAMES - 1;
const SS = 3; // supersample factor: zoompan crops whole pixels, so work 3x larger

const args = ["-y", "-v", "error", "-hide_banner"];
SHOTS.forEach((s) => {
  args.push("-loop", "1", "-framerate", String(FPS), "-t", String(CLIP), "-i", s.src);
});

const parts = [];
SHOTS.forEach((s, i) => {
  const z = `${s.z0}+${s.dz}*on/${N}`;
  const x = `iw/2-(iw/zoom/2)+${s.dx}*(on/${N}-0.5)`;
  const y = `ih/2-(ih/zoom/2)+${s.dy}*(on/${N}-0.5)`;
  parts.push(
    `[${i}:v]scale=${W * SS}:${H * SS}:force_original_aspect_ratio=increase,` +
      `crop=${W * SS}:${H * SS},setsar=1,` +
      `zoompan=z='${z}':x='${x}':y='${y}':d=1:s=${W}x${H}:fps=${FPS},` +
      `${s.grade ?? "eq=contrast=1.05:saturation=1.06"},` +
      `format=yuv420p[s${i}]`,
  );
});

let prev = "s0";
SHOTS.slice(1).forEach((_, i) => {
  const k = i + 1;
  const out = k === SHOTS.length - 1 ? "vx" : `x${k}`;
  parts.push(
    `[${prev}][s${k}]xfade=transition=fade:duration=${XFADE}:` +
      `offset=${(k * (CLIP - XFADE)).toFixed(3)}[${out}]`,
  );
  prev = out;
});

const total = (SHOTS.length * CLIP - (SHOTS.length - 1) * XFADE).toFixed(2);
parts.push(
  `[${prev}]` +
    `fade=t=in:st=0:d=0.8,fade=t=out:st=${(Number(total) - 0.8).toFixed(2)}:d=0.8,` +
    `format=yuv420p[v]`,
);
args.push("-filter_complex", parts.join(";"), "-map", "[v]", "-t", total);
args.push(
  "-c:v", "libx264", "-preset", "slow", "-crf", process.env.CRF ?? "31", "-tune", "stillimage",
  "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.0",
  "-g", "48", "-keyint_min", "48", "-sc_threshold", "0",
  "-movflags", "+faststart", "-an", OUT,
);

const started = Date.now();
execFileSync("ffmpeg", args, { stdio: "inherit" });
const mb = (statSync(OUT).size / 1e6).toFixed(2);
console.log(`${OUT} — ${total}s, ${SHOTS.length} shots, ${mb} MB, ${((Date.now() - started) / 1000).toFixed(0)}s render`);
