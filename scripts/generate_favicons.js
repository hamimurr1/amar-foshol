import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { Buffer } from 'buffer';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');

// 1. Create the professional AmarFoshol Agricultural Leaf SVG Favicon
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f0fdf4" />
      <stop offset="100%" stop-color="#dcfce7" />
    </linearGradient>
    <linearGradient id="leafGradMain" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4ade80" />
      <stop offset="45%" stop-color="#16a34a" />
      <stop offset="100%" stop-color="#14532d" />
    </linearGradient>
    <linearGradient id="leafGradSub" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#86efac" />
      <stop offset="55%" stop-color="#22c55e" />
      <stop offset="100%" stop-color="#15803d" />
    </linearGradient>
    <filter id="leafShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-color="#052e16" flood-opacity="0.28" />
    </filter>
  </defs>

  <!-- High-contrast badge for light & dark browser tabs -->
  <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#bgGrad)" stroke="#86efac" stroke-width="2" />

  <!-- Agricultural Sprout & Leaves -->
  <g filter="url(#leafShadow)">
    <!-- Main Right Leaf -->
    <path d="M32 52 C32 40 40 32 50 28 C50 15 37 11 25 18 C22 20 22 23 24 24 C32 28 34 36 32 52 Z" 
          fill="url(#leafGradMain)" />
    
    <!-- Main Central Leaf Vein -->
    <path d="M32 52 C32 38 36 27 45 22" 
          fill="none" stroke="#bbf7d0" stroke-width="2" stroke-linecap="round" />
    
    <!-- Secondary Left Sprout Leaf -->
    <path d="M32 46 C27 38 18 34 13 36 C12 26 21 21 29 25 C27 32 28 38 32 46 Z" 
          fill="url(#leafGradSub)" />
    
    <!-- Secondary Vein -->
    <path d="M30 42 C26 36 21 33 15 35" 
          fill="none" stroke="#dcfce7" stroke-width="1.5" stroke-linecap="round" />
  </g>

  <!-- Sprout Base Bud -->
  <circle cx="32" cy="52" r="2.5" fill="#14532d" />
</svg>`;

fs.writeFileSync(path.join(publicDir, 'favicon.svg'), svgContent, 'utf8');
console.log('✓ Created public/favicon.svg');

// 2. Pure JavaScript PNG Encoder
function encodePng(width, height, rgbaBuffer) {
  const rowSize = width * 4;
  const filtered = Buffer.alloc(height * (rowSize + 1));
  for (let y = 0; y < height; y++) {
    filtered[y * (rowSize + 1)] = 0; // Filter 0: None
    rgbaBuffer.copy(filtered, y * (rowSize + 1) + 1, y * rowSize, (y + 1) * rowSize);
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const toCrc = Buffer.concat([typeBuf, data]);
    const crcVal = zlib.crc32(toCrc);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crcVal, 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  // IHDR
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // 8-bit depth
  ihdrData[9] = 6; // Color type 6: RGBA
  ihdrData[10] = 0; // Deflate
  ihdrData[11] = 0; // Filter
  ihdrData[12] = 0; // Interlace None
  const ihdrChunk = makeChunk('IHDR', ihdrData);

  // IDAT
  const compressed = zlib.deflateSync(filtered);
  const idatChunk = makeChunk('IDAT', compressed);

  // IEND
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// 3. Render Leaf Pixel Art at given resolution
function renderLeafRgba(size) {
  const buf = Buffer.alloc(size * size * 4);

  function setPixel(x, y, r, g, b, a = 255) {
    if (x < 0 || x >= size || y < 0 || y >= size) return;
    const idx = (y * size + x) * 4;
    // Alpha blending
    const curA = buf[idx + 3] / 255;
    const newA = a / 255;
    const outA = newA + curA * (1 - newA);
    if (outA > 0) {
      buf[idx] = Math.round((r * newA + buf[idx] * curA * (1 - newA)) / outA);
      buf[idx + 1] = Math.round((g * newA + buf[idx + 1] * curA * (1 - newA)) / outA);
      buf[idx + 2] = Math.round((b * newA + buf[idx + 2] * curA * (1 - newA)) / outA);
      buf[idx + 3] = Math.round(outA * 255);
    }
  }

  const center = size / 2;
  const radius = size * 0.46;

  // Background rounded badge
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - center;
      const dy = y - center;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= radius) {
        const edge = radius - dist;
        const alpha = Math.min(255, Math.max(0, Math.round(edge * 255)));
        // Green badge gradient (#f0fdf4 to #dcfce7)
        const t = (y / size);
        const r = Math.round(240 * (1 - t) + 220 * t);
        const g = Math.round(253 * (1 - t) + 252 * t);
        const b = Math.round(244 * (1 - t) + 231 * t);
        setPixel(x, y, r, g, b, alpha);
      }
    }
  }

  // Draw Leaf Shape on top
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x - center) / (size * 0.4); // -1.2 to 1.2
      const ny = (y - center) / (size * 0.4); // -1.2 to 1.2

      // Main Leaf equation: (x - y*0.3)^2 + (y + 0.1)^2 < curved region
      const inMainLeaf = (nx > -0.3 && nx < 0.8 && ny > -0.7 && ny < 0.8 &&
        Math.pow(nx - 0.25, 2) + Math.pow(ny - 0.1, 2) < 0.42 &&
        nx - ny * 0.5 > -0.2 && nx + ny < 0.95);

      const inSubLeaf = (nx > -0.8 && nx < 0.2 && ny > -0.2 && ny < 0.7 &&
        Math.pow(nx + 0.3, 2) + Math.pow(ny - 0.2, 2) < 0.28 &&
        ny - nx * 0.6 < 0.8);

      if (inMainLeaf) {
        const gradientT = (ny + 0.7) / 1.5;
        const r = Math.round(34 * (1 - gradientT) + 20 * gradientT);
        const g = Math.round(197 * (1 - gradientT) + 95 * gradientT);
        const b = Math.round(94 * (1 - gradientT) + 40 * gradientT);
        setPixel(x, y, r, g, b, 255);
      } else if (inSubLeaf) {
        const gradientT = (ny + 0.2) / 0.9;
        const r = Math.round(74 * (1 - gradientT) + 22 * gradientT);
        const g = Math.round(222 * (1 - gradientT) + 163 * gradientT);
        const b = Math.round(128 * (1 - gradientT) + 74 * gradientT);
        setPixel(x, y, r, g, b, 240);
      }
    }
  }

  // Main Leaf Vein (bright emerald highlight)
  for (let i = 0; i <= size * 0.6; i++) {
    const t = i / (size * 0.6);
    const px = Math.round(center + (t * size * 0.28));
    const py = Math.round(center + size * 0.25 - (t * size * 0.55));
    setPixel(px, py, 187, 247, 208, 230);
  }

  // Base stem point
  const stemX = Math.round(center);
  const stemY = Math.round(center + size * 0.28);
  setPixel(stemX, stemY, 20, 83, 45, 255);
  setPixel(stemX - 1, stemY, 20, 83, 45, 200);
  setPixel(stemX + 1, stemY, 20, 83, 45, 200);

  return buf;
}

// Generate PNGs
const png32Buffer = encodePng(32, 32, renderLeafRgba(32));
fs.writeFileSync(path.join(publicDir, 'favicon-32x32.png'), png32Buffer);
fs.writeFileSync(path.join(publicDir, 'favicon.png'), png32Buffer);
console.log('✓ Created public/favicon-32x32.png and public/favicon.png');

const png16Buffer = encodePng(16, 16, renderLeafRgba(16));
fs.writeFileSync(path.join(publicDir, 'favicon-16x16.png'), png16Buffer);
console.log('✓ Created public/favicon-16x16.png');

const png180Buffer = encodePng(180, 180, renderLeafRgba(180));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), png180Buffer);
console.log('✓ Created public/apple-touch-icon.png');

// 4. Create standard ICO file embedding 32x32 PNG and 16x16 PNG
function createIco(images) {
  // images: array of { width, height, pngBuffer }
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // Reserved 0
  header.writeUInt16LE(1, 2); // Type 1: Icon
  header.writeUInt16LE(images.length, 4); // Count of images

  let offset = 6 + images.length * 16;
  const dirEntries = [];
  const imageBuffers = [];

  for (const img of images) {
    const entry = Buffer.alloc(16);
    entry[0] = img.width === 256 ? 0 : img.width;
    entry[1] = img.height === 256 ? 0 : img.height;
    entry[2] = 0; // Color count
    entry[3] = 0; // Reserved
    entry.writeUInt16LE(1, 4); // Color planes
    entry.writeUInt16LE(32, 6); // Bits per pixel
    entry.writeUInt32LE(img.pngBuffer.length, 8); // Size
    entry.writeUInt32LE(offset, 12); // Offset

    dirEntries.push(entry);
    imageBuffers.push(img.pngBuffer);
    offset += img.pngBuffer.length;
  }

  return Buffer.concat([header, ...dirEntries, ...imageBuffers]);
}

const icoBuffer = createIco([
  { width: 32, height: 32, pngBuffer: png32Buffer },
  { width: 16, height: 16, pngBuffer: png16Buffer }
]);
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer);
console.log('✓ Created public/favicon.ico');

// 5. Delete obsolete Vite icon in src/assets if exists
const viteAsset = path.join(rootDir, 'src', 'assets', 'vite.svg');
if (fs.existsSync(viteAsset)) {
  fs.unlinkSync(viteAsset);
  console.log('✓ Removed obsolete src/assets/vite.svg');
}
