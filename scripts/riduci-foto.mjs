// Pages CMS uploads full-size phone photos, but the site never serves more than 1600 px.
// Shrink oversized originals in place so the repository, CMS and builds stay light.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const MAX_SIDE = 2400;
const folders = process.argv.slice(2);
const megabytes = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`;
let changed = 0;

async function shrinkPhotos(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      await shrinkPhotos(file);
      continue;
    }
    if (!entry.isFile() || !/\.(jpe?g|png|webp)$/i.test(entry.name)) continue;

    const original = await readFile(file);
    const image = sharp(original);
    const { width, height, format } = await image.metadata();
    if (Math.max(width, height) <= MAX_SIDE) continue;

    image.rotate().resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true });
    if (format === 'jpeg') image.jpeg({ quality: 82, mozjpeg: true, progressive: true });
    if (format === 'png') image.png({ compressionLevel: 9 });
    if (format === 'webp') image.webp({ quality: 82 });

    const { data, info } = await image.toBuffer({ resolveWithObject: true });
    await writeFile(file, data);
    console.log(`${file}: ${megabytes(original.length)} -> ${megabytes(data.length)}, ${width}x${height} -> ${info.width}x${info.height}`);
    changed++;
  }
}

for (const folder of folders.length ? folders : ['src/img/libri', 'src/img/sito']) {
  await shrinkPhotos(folder);
}
console.log(`Total: ${changed} ${changed === 1 ? 'photo' : 'photos'} shrunk.`);
