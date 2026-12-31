/**
 * Generates public/og-image.png (1200x630 share image) from the official
 * full logo lockup in public/logo.png: shield + runner, SMART PE INDIA,
 * gold rule and "Plan Smarter. Teach Better." — centred on white with
 * navy/gold brand bars so WhatsApp/Facebook/X shares never crop the logo.
 * Pure Node (zlib only), no extra dependency. Run before vite build.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = process.cwd();
const srcPath = path.resolve(root, 'public/logo.png');
const outPath = path.resolve(root, 'public/og-image.png');

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('logo.png is not a PNG');
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idat = [];
  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + len;
  }
  if (bitDepth !== 8 || interlace !== 0 || ![2, 6].includes(colorType)) {
    throw new Error(`Unsupported logo.png format depth=${bitDepth} color=${colorType} interlace=${interlace}`);
  }
  const channels = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const rgba = Buffer.alloc(width * height * 4);
  let pos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[pos++];
    const rowStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const value = raw[pos++];
      const left = x >= channels ? rgba[rowStart + x - channels] : 0;
      const up = y > 0 ? rgba[rowStart - stride + x] : 0;
      const upLeft = y > 0 && x >= channels ? rgba[rowStart - stride + x - channels] : 0;
      let recon = value;
      if (filter === 1) recon = (value + left) & 0xff;
      else if (filter === 2) recon = (value + up) & 0xff;
      else if (filter === 3) recon = (value + Math.floor((left + up) / 2)) & 0xff;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        const pred = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
        recon = (value + pred) & 0xff;
      } else if (filter !== 0) {
        throw new Error(`Unsupported PNG filter ${filter}`);
      }
      rgba[rowStart + x] = recon;
    }
    if (channels === 3) {
      for (let x = width - 1; x >= 0; x--) {
        const s = y * stride + x * 3;
        const d = (y * width + x) * 4;
        rgba[d] = rgba[s];
        rgba[d + 1] = rgba[s + 1];
        rgba[d + 2] = rgba[s + 2];
        rgba[d + 3] = 255;
      }
    }
  }
  return { width, height, rgba };
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const logo = decodePng(fs.readFileSync(srcPath));
const W = 1200;
const H = 630;
const out = Buffer.alloc(W * H * 4);
const NAVY = [13, 43, 82, 255];
const GOLD = [212, 160, 23, 255];
const WHITE = [255, 255, 255, 255];

function fillRect(x0, y0, x1, y1, [r, g, b, a]) {
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * W + x) * 4;
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
      out[i + 3] = a;
    }
  }
}

fillRect(0, 0, W, H, WHITE);
fillRect(0, 0, W, 18, NAVY);
fillRect(0, 18, W, 24, GOLD);
fillRect(0, H - 24, W, H - 18, GOLD);
fillRect(0, H - 18, W, H, NAVY);

// Full official lockup, scaled to fit with safe margins (bilinear).
const target = 560;
const scale = Math.min(target / logo.width, target / logo.height);
const dw = Math.round(logo.width * scale);
const dh = Math.round(logo.height * scale);
const dx = Math.round((W - dw) / 2);
const dy = Math.round((H - dh) / 2);
for (let y = 0; y < dh; y++) {
  const sy = ((y + 0.5) / scale) - 0.5;
  const y0 = Math.max(0, Math.floor(sy));
  const y1 = Math.min(logo.height - 1, y0 + 1);
  const fy = Math.min(1, Math.max(0, sy - y0));
  for (let x = 0; x < dw; x++) {
    const sx = ((x + 0.5) / scale) - 0.5;
    const x0 = Math.max(0, Math.floor(sx));
    const x1 = Math.min(logo.width - 1, x0 + 1);
    const fx = Math.min(1, Math.max(0, sx - x0));
    const di = ((dy + y) * W + dx + x) * 4;
    for (let c = 0; c < 4; c++) {
      const top = logo.rgba[(y0 * logo.width + x0) * 4 + c] * (1 - fx)
        + logo.rgba[(y0 * logo.width + x1) * 4 + c] * fx;
      const bottom = logo.rgba[(y1 * logo.width + x0) * 4 + c] * (1 - fx)
        + logo.rgba[(y1 * logo.width + x1) * 4 + c] * fx;
      const value = top * (1 - fy) + bottom * fy;
      if (c === 3) {
        out[di + 3] = 255;
      } else {
        const alpha = value; // logo is on white; keep colour channels as-is
        out[di + c] = Math.round(alpha);
      }
    }
    // Composite over white using source alpha.
    const a = (logo.rgba[(y0 * logo.width + x0) * 4 + 3]) / 255;
    if (a < 1) {
      for (let c = 0; c < 3; c++) out[di + c] = Math.round(out[di + c] * a + 255 * (1 - a));
    }
  }
}

fs.writeFileSync(outPath, encodePng(W, H, out));
console.log(`[generateBrandAssets] Wrote public/og-image.png ${W}x${H} from official logo lockup`);
