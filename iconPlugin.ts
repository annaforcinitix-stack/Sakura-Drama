import { deflateSync } from "node:zlib";

// Genera le icone PNG (fiore Sakura + SU) al momento della build,
// cosi' nel repository restano solo file di testo.
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf: Buffer) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
// Lettere SU come segmenti (coordinate 0..1)
const strokes: [number, number, number, number][] = [
  // S
  [0.43, 0.79, 0.34, 0.77], [0.34, 0.77, 0.30, 0.81], [0.30, 0.81, 0.36, 0.845], [0.36, 0.845, 0.43, 0.87], [0.43, 0.87, 0.39, 0.905], [0.39, 0.905, 0.30, 0.90],
  // U
  [0.52, 0.78, 0.52, 0.90], [0.52, 0.90, 0.66, 0.90], [0.66, 0.90, 0.66, 0.78],
];
function distSeg(px: number, py: number, [x1, y1, x2, y2]: [number, number, number, number]) {
  const dx = x2 - x1, dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
function pixel(x: number, y: number): [number, number, number] {
  // sfondo rosa tenue con alone
  const dCenter = Math.hypot(x - 0.5, y - 0.42);
  let r = 251, g = 231, b = 238;
  if (dCenter < 0.46) { const t = 1 - dCenter / 0.46; r = 251 - 18 * t; g = 231 - 72 * t; b = 238 - 48 * t; }
  // petali
  const cx = 0.5, cy = 0.40;
  for (let i = 0; i < 5; i++) {
    const a = (-90 + i * 72) * Math.PI / 180;
    const px = cx + Math.cos(a) * 0.155, py = cy + Math.sin(a) * 0.155;
    const dx = x - px, dy = y - py;
    const u = dx * Math.cos(a) + dy * Math.sin(a);
    const v = -dx * Math.sin(a) + dy * Math.cos(a);
    const e = (u / 0.19) ** 2 + (v / 0.135) ** 2;
    if (e < 1) { r = 242; g = 130; b = 171; if (e > 0.82) { r = 255; g = 240; b = 246; } }
  }
  if (Math.hypot(x - cx, y - cy) < 0.055) { r = 255; g = 246; b = 220; }
  for (const s of strokes) if (distSeg(x, y, s) < 0.016) { r = 93; g = 37; b = 71; }
  return [r, g, b];
}
export function iconPng(size: number) {
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let j = 0; j < size; j++) {
    raw[j * (size * 3 + 1)] = 0;
    for (let i = 0; i < size; i++) {
      const [r, g, b] = pixel(i / size, j / size);
      const o = j * (size * 3 + 1) + 1 + i * 3;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]);
}
export function sakuraIcons() {
  return {
    name: "sakura-icons",
    generateBundle(this: { emitFile: (f: object) => void }) {
      for (const [name, size] of [["sakura-su-64.png", 64], ["sakura-su-192.png", 192], ["sakura-su-512.png", 512], ["sakura-su-maskable.png", 512]] as const) {
        this.emitFile({ type: "asset", fileName: name, source: iconPng(size) });
      }
    },
  };
}
