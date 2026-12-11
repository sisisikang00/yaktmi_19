import sharp from 'sharp';
import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';

// Extract original pixels only. No image generation, redrawing, or portrait assets.
const root = process.cwd();
const reference = path.resolve(root, '../yack (1).png');
const sheet = path.resolve(root, '../yack (2).png');
const out = path.resolve(root, 'public/assets/desktop');
await mkdir(out, { recursive: true });
await mkdir(path.resolve(root, 'docs/desktop-reference'), { recursive: true });
await copyFile(reference, path.resolve(root, 'docs/desktop-reference/reference.png'));
const manifest = [];

async function extract(name, source, box, transparent = true, mode = 'light') {
  const [left, top, width, height] = box;
  const { data, info } = await sharp(source).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (transparent) {
    // Remove edge-connected backdrop, preserving all enclosed white pixels.
    const seen = new Uint8Array(width * height);
    const queue = [];
    function visit(x, y) {
      if (x < 0 || y < 0 || x >= width || y >= height) return;
      const index = y * width + x;
      if (seen[index]) return;
      const offset = index * 4;
      const [r, g, b] = data.subarray(offset, offset + 3);
      const background = mode === 'footer'
        ? b > r * 1.8 && r < 36 && g < 71
        : mode === 'ghost'
          ? r > 140 && g > 140 && b > r + 48 && b > g + 48
        : mode === 'decoration'
          ? r > 140 && g > 140 && b > r + 22 && b > g + 22
        : mode === 'scenery'
          ? r > 150 && g > 150 && b > r + 6 && b > g + 6 && Math.abs(r - g) < 38
          : Math.min(r, g, b) > 115;
      if (!background) return;
      seen[index] = 1;
      queue.push(index);
    }
    for (let x = 0; x < width; x++) { visit(x, 0); visit(x, height - 1); }
    for (let y = 0; y < height; y++) { visit(0, y); visit(width - 1, y); }
    for (let q = 0; q < queue.length; q++) {
      const index = queue[q], x = index % width, y = Math.floor(index / width);
      data[index * 4 + 3] = 0;
      visit(x - 1, y); visit(x + 1, y); visit(x, y - 1); visit(x, y + 1);
    }
  }
  if (['hero-character', 'hero-slogan'].includes(name)) {
    const seen = new Uint8Array(width * height);
    let largest = [];
    for (let start = 0; start < width * height; start++) {
      if (seen[start] || !data[start * 4 + 3]) continue;
      const component = [start]; seen[start] = 1;
      for (let q = 0; q < component.length; q++) {
        const index = component[q], x = index % width, y = Math.floor(index / width);
        for (const [nx, ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]) {
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const n = ny * width + nx;
          if (!seen[n] && data[n * 4 + 3]) { seen[n] = 1; component.push(n); }
        }
      }
      if (component.length > largest.length) largest = component;
    }
    const keep = new Set(largest);
    for (let i = 0; i < width * height; i++) if (!keep.has(i)) data[i * 4 + 3] = 0;
  }
  if (name === 'lower-land') {
    for (let y = 0; y < 14; y++) for (let x = 340; x < 1150; x++) data[(y * width + x) * 4 + 3] = 0;
  }
  await sharp(data, { raw: info }).png().toFile(path.join(out, `${name}.png`));
  manifest.push({ name, source: path.basename(source), box, transparent, mode });
}

// Main reference supplies the final hero's exact artwork and scenery.
await extract('hero-logo', reference, [448, 115, 313, 129]);
await extract('hero-emphasis', reference, [394, 110, 44, 57]);
await extract('hero-tagline', reference, [506, 252, 198, 30]);
await extract('hero-slogan', reference, [441, 290, 343, 94]);
await extract('hero-character', reference, [833, 182, 193, 204]);
await extract('cloud', sheet, [810, 802, 72, 39]);
await extract('ghost-cloud-left', reference, [0, 199, 110, 58], true, 'ghost');
await extract('ghost-cloud-right', reference, [1348, 234, 113, 57], true, 'ghost');
await extract('body-cloud-left', reference, [25, 592, 94, 44], true, 'decoration');
await extract('body-cloud-right', reference, [1365, 640, 100, 38], true, 'decoration');
await extract('white-spark', reference, [1018, 162, 45, 43], true, 'decoration');
await extract('small-white-spark', reference, [140, 225, 22, 25], true, 'decoration');
await extract('spark-trail', reference, [1064, 171, 56, 43], true, 'decoration');
await extract('spark', sheet, [770, 805, 26, 27]);
await extract('hero-land-left', reference, [0, 262, 442, 169], true, 'scenery');
await extract('hero-land-right', reference, [1024, 297, 463, 134], true, 'scenery');
await extract('hero-grass', reference, [437, 390, 587, 18], true, 'scenery');
await extract('lower-land', reference, [0, 732, 1487, 103], true, 'scenery');
await extract('footer-land', reference, [884, 900, 582, 115], true, 'footer');

// Navigation and functional icons come directly from the supplied asset package.
await extract('nav-home', sheet, [885, 126, 47, 42]);
await extract('nav-search', sheet, [965, 126, 44, 42]);
await extract('nav-book', sheet, [1038, 126, 47, 40]);
await extract('nav-saved', sheet, [1119, 126, 39, 42]);
await extract('pill', sheet, [1236, 490, 52, 52]);
await extract('camera', sheet, [1161, 490, 57, 49]);
await extract('card-search-icon', sheet, [773, 654, 64, 62]);
await extract('card-book-icon', sheet, [1038, 654, 64, 62]);
await extract('card-saved-icon', sheet, [1295, 655, 65, 61]);
await extract('card-search-copy', reference, [333, 561, 168, 70]);
await extract('card-book-copy', reference, [721, 561, 163, 70]);
await extract('card-saved-copy', reference, [1100, 561, 147, 70]);

for (const [name, left, top, width, height] of [
  ['card-search', 187, 529, 362, 135],
  ['card-book', 573, 530, 358, 134],
  ['card-saved', 954, 530, 346, 134],
]) {
  await extract(`${name}-frame`, reference, [left, top, width, height]);
  await extract(`${name}-fill`, reference, [left + 20, top + 20, 2, height - 40], false);
}
await extract('header-logo', reference, [205, 17, 128, 51], true, 'footer');
await extract('footer-logo', reference, [103, 852, 97, 40], true, 'footer');
await extract('search-button', reference, [991, 436, 174, 63]);

await writeFile(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));
const thumbs = manifest.filter(item => !item.name.endsWith('-fill')).map(async ({ name }, index) => ({
  input: await sharp(path.join(out, `${name}.png`)).resize(220, 120, { fit: 'contain', background: '#d2cefa' }).png().toBuffer(),
  left: (index % 4) * 240, top: Math.floor(index / 4) * 140,
}));
const rows = Math.ceil(thumbs.length / 4);
await sharp({ create: { width: 960, height: rows * 140, channels: 4, background: '#d2cefa' } }).composite(await Promise.all(thumbs)).png().toFile(path.resolve(root, 'docs/desktop-reference/assets-preview.png'));
console.log(`Extracted ${manifest.length} assets from the supplied desktop reference and asset package.`);
