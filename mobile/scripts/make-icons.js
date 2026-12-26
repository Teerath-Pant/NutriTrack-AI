// Draws the app icons: a calorie ring with a leaf-green dot. Run: node scripts/make-icons.js
const fs = require('fs');
const zlib = require('zlib');

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => (buf.reduce((c, b) => crcTable[(c ^ b) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc(body), body.length + 4);
  return out;
}

function png(size, pixel) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) raw.set(pixel(x + 0.5 - size / 2, y + 0.5 - size / 2), y * (size * 4 + 1) + 1 + x * 4);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const BACKGROUND = [13, 17, 23, 255];
const GREEN = [34, 197, 94];
const TRACK = [48, 54, 61];

function icon(size, scale, { background, mono }) {
  const outer = size * 0.34 * scale;
  const inner = outer * 0.72;
  const dot = outer * 0.3;
  return png(size, (x, y) => {
    const r = Math.hypot(x, y);
    const cover = (edge) => Math.min(Math.max(edge + 0.5, 0), 1);
    const ring = cover(outer - r) * cover(r - inner);
    const angle = (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI);
    const filled = angle < 2 * Math.PI * 0.78;
    const color = mono ? [255, 255, 255] : filled || r < inner ? GREEN : TRACK;
    const alpha = Math.max(ring, cover(dot - r));
    if (!background) return [...color, Math.round(alpha * 255)];
    return [...color.map((c, i) => Math.round(c * alpha + background[i] * (1 - alpha))), 255];
  });
}

const dir = 'assets/images';
fs.writeFileSync(`${dir}/icon.png`, icon(1024, 1.2, { background: BACKGROUND }));
fs.writeFileSync(`${dir}/android-icon-foreground.png`, icon(1024, 0.85, {}));
fs.writeFileSync(`${dir}/android-icon-monochrome.png`, icon(1024, 0.85, { mono: true }));
fs.writeFileSync(`${dir}/splash-icon.png`, icon(512, 1.3, {}));
