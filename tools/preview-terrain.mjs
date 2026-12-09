
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { groundPixels, dirtPixels } from '../src/terrain-texture.js';

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n += 1) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function writePng(path, rgba, w, h) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y += 1) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  writeFileSync(path, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))
  ]));
}

const S = 256;
const grassPx = groundPixels(S, S);
const dirtPx = dirtPixels(S, S);

// Satu lembar: rumput di atas, tanah di bawah, plus versi diulang 3x3
// untuk memastikan pola tidak terlihat seperti kotak.
const TILE = 3;
const W = S * TILE, H = S * TILE * 2;
const sheet = new Uint8ClampedArray(W * H * 4);
for (let ty = 0; ty < TILE * 2; ty += 1) {
  const src = ty < TILE ? grassPx : dirtPx;
  for (let y = 0; y < S; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const s = ((y * S) + (x % S)) * 4;
      const d = ((ty * S + y) * W + x) * 4;
      sheet[d] = src[s]; sheet[d + 1] = src[s + 1]; sheet[d + 2] = src[s + 2]; sheet[d + 3] = 255;
    }
  }
}
writePng('/data/data/com.termux/files/home/vtmp/terrain-preview.png', sheet, W, H);

function stats(px) {
  let r = 0, g = 0, b = 0, mn = 255, mx = 0;
  for (let i = 0; i < px.length; i += 4) {
    r += px[i]; g += px[i + 1]; b += px[i + 2];
    const lum = (px[i] + px[i + 1] + px[i + 2]) / 3;
    if (lum < mn) mn = lum;
    if (lum > mx) mx = lum;
  }
  const n = px.length / 4;
  return `rata2=(${(r / n).toFixed(0)},${(g / n).toFixed(0)},${(b / n).toFixed(0)}) rentang terang=${mn.toFixed(0)}-${mx.toFixed(0)}`;
}
console.log('rumput', stats(grassPx));
console.log('tanah ', stats(dirtPx));
