// Oynatıcıyı tek dosyalık (index.html + player.js) pakete çevirir; sunucu /player altında sunar, APK içine de gömülür.
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, 'dist');
fs.mkdirSync(dist, { recursive: true });
await build({ entryPoints: [path.join(here, 'src/main.js')], bundle: true, minify: true, format: 'iife', target: ['chrome70'], outfile: path.join(dist, 'player.js') });
fs.copyFileSync(path.join(here, 'index.html'), path.join(dist, 'index.html'));
const assets = path.join(here, '../android/app/src/main/assets/player');
fs.mkdirSync(assets, { recursive: true });
for (const f of ['index.html', 'player.js']) fs.copyFileSync(path.join(dist, f), path.join(assets, f));
console.log('player built');
