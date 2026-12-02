// Egzersiz görsellerini derleme için public/assets/images altına optimize ederek kopyalar.
// Kaynak: src/assets/images/*.jpg -> Hedef: public/assets/images/*.jpg (en fazla 900px, kalite 72)
import sharp from 'sharp';
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'src/assets/images');
const outDir = path.join(root, 'public/src/assets/images');

await mkdir(outDir, { recursive: true });

const files = (await readdir(srcDir)).filter(f => /\.(jpe?g|png|webp)$/i.test(f));
let total = 0;

for (const file of files) {
  const outPath = path.join(outDir, file.replace(/\.(png|webp)$/i, '.jpg'));
  await sharp(path.join(srcDir, file))
    .resize({ width: 900, height: 900, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 72, mozjpeg: true })
    .toFile(outPath);
  total += 1;
}

console.log(`${total} görsel optimize edilerek public/src/assets/images içine yazıldı.`);
