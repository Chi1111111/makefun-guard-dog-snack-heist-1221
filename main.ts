// Security Has Joined the Heist
// Copies the guard-dog illustration to the make.fun output folder as entry.jpg.
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "guard-dog.jpg");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const target = join(outDir, "entry.jpg");

if (!existsSync(source)) {
  throw new Error(`Source image missing: ${source}`);
}
const sourceBytes = statSync(source).size;
if (sourceBytes < 10_000) {
  throw new Error(`Source image suspiciously small: ${sourceBytes} bytes`);
}
// JPEG magic bytes check (FF D8 FF) so we never ship a renamed non-image.
const head = readFileSync(source).subarray(0, 3);
if (!(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
  throw new Error("Source file is not a JPEG");
}

// Guard against a truncated tail: a complete JPEG ends with FF D9.
const tail = readFileSync(source).subarray(-2);
if (!(tail[0] === 0xff && tail[1] === 0xd9)) {
  throw new Error("Source JPEG is truncated (missing end-of-image marker)");
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

const writtenBytes = statSync(target).size;
if (writtenBytes !== sourceBytes) {
  throw new Error(`Read-back size mismatch: wrote ${writtenBytes}, source ${sourceBytes}`);
}
const readBack = readFileSync(target);
if (readBack.length !== sourceBytes || !readBack.equals(readFileSync(source))) {
  throw new Error("Read-back bytes differ from source image");
}
console.log(`entry.jpg written: ${writtenBytes} bytes -> ${target}`);
