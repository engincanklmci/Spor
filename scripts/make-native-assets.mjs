// public/assets/logo.png dosyasından Android ikon ve splash kaynaklarını üretir.
// Kullanım: node scripts/make-native-assets.mjs
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const source = path.join(root, 'public/assets/logo.png');
const out = path.join(root, 'assets');
const background = { r: 0x17, g: 0x19, b: 0x1c, alpha: 1 }; // Iron Dark antrasit

await mkdir(out, { recursive: true });

// Ana uygulama ikonu: 1024x1024, koyu zemin
await sharp(source)
  .resize(1024, 1024, { fit: 'contain', background })
  .png()
  .toFile(path.join(out, 'icon.png'));

// Adaptive icon ön planı: saydam zemin
await sharp(source)
  .resize(1024, 1024, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toFile(path.join(out, 'icon-only.png'));

// Açılış ekranı: 2732x2732, ortada logo
const inner = await sharp(source)
  .resize(512, 512, { fit: 'contain', background })
  .toBuffer();

await sharp({ create: { width: 2732, height: 2732, channels: 4, background } })
  .composite([{ input: inner, gravity: 'center' }])
  .png()
  .toFile(path.join(out, 'splash.png'));

console.log('assets/icon.png, assets/icon-only.png ve assets/splash.png üretildi.');
