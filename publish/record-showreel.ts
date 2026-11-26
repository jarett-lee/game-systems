import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright";
import { build, preview } from "vite";

const formats = {
  vertical: { width: 540, height: 960, safeArea: "80px 72px 200px 32px" },
  landscape: { width: 960, height: 540, safeArea: "24px" },
} as const;

type Format = keyof typeof formats;

const fps = 60;
const scale = 2;
const holdAtEnd = fps;
const longestShowreel = fps * 180;

const root = resolve(import.meta.dirname, "..");
const configFile = resolve(root, "vite.config.ts");

function isFormat(name: string): name is Format {
  return name in formats;
}

const { values } = parseArgs({
  options: {
    system: { type: "string", default: "grid-placement" },
    format: { type: "string", default: "vertical" },
  },
});
const { system, format } = values;
if (!isFormat(format)) throw new Error(`Unknown format "${format}". Use one of: ${Object.keys(formats).join(", ")}`);
const { width, height, safeArea } = formats[format];

const outDir = resolve(root, "publish", "out", system);
const outFile = resolve(outDir, `showreel-${format}.mp4`);
mkdirSync(outDir, { recursive: true });

await build({ configFile, logLevel: "warn" });
const server = await preview({ configFile, logLevel: "warn", preview: { port: 0 } });
const base = server.resolvedUrls?.local[0];
if (!base) throw new Error("The preview server has no local URL");

const ffmpeg = spawn(
  "ffmpeg",
  ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "png", "-i", "-"]
    .concat(["-c:v", "libx264", "-crf", "18", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", outFile]),
  { stdio: ["pipe", "inherit", "inherit"] },
);
const encoded = once(ffmpeg, "close");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
await page.addInitScript((padding: string) => {
  document.addEventListener("readystatechange", () => {
    if (document.readyState !== "interactive") return;
    const style = document.createElement("style");
    style.textContent = `body.recording .page { box-sizing: border-box; padding: ${padding} !important; }`;
    document.head.append(style);
  });
}, safeArea);
await page.clock.install({ time: 0 });
await page.clock.pauseAt(1000);
await page.goto(`${base}${system}/?showreel`);

const finished = () => page.evaluate(() => document.body.dataset["showreel"] === "done");
let frames = 0;
let hold = holdAtEnd;
while (hold > 0) {
  if (frames >= longestShowreel) throw new Error(`The Showreel didn't finish within ${longestShowreel / fps} s`);
  await page.clock.runFor(1000 / fps);
  if (!ffmpeg.stdin.write(await page.screenshot())) await once(ffmpeg.stdin, "drain");
  frames++;
  if (await finished()) hold--;
}

await browser.close();
ffmpeg.stdin.end();
const [code] = await encoded;
await server.close();
if (code !== 0) throw new Error(`ffmpeg exited with code ${code}`);
console.log(`${outFile} (${frames} frames, ${(frames / fps).toFixed(1)} s)`);
