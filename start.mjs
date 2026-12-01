// Tek komut: npm start  →  eksikse bağımlılıkları kurar, arayüzü derler ve sunucuyu başlatır.
import { spawnSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const [maj, min] = process.versions.node.split('.').map(Number);
if (maj < 22 || (maj === 22 && min < 5)) { console.error(`Node.js 22.5 veya üstü gerekli (kurulu: ${process.versions.node}). https://nodejs.org`); process.exit(1); }
const sh = process.platform === 'win32';
const run = (cmd, args) => { const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit', shell: sh }); if (r.status !== 0) process.exit(r.status || 1); };
const has = (p) => fs.existsSync(path.join(root, p));
// Kaynaklardan herhangi biri derlemeden yeniyse yeniden derle
const newest = (dir) => { let m = 0; for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) { if (e.name === 'node_modules' || e.name === 'dist') continue; const p = path.join(dir, e.name); m = Math.max(m, e.isDirectory() ? newest(p) : fs.statSync(path.join(root, p)).mtimeMs); } return m; };
const stale = (out, dirs) => !has(out) || Math.max(...dirs.map(newest)) > fs.statSync(path.join(root, out)).mtimeMs;

if (!has('node_modules/express') || !has('node_modules/vite')) { console.log('› Bağımlılıklar kuruluyor…'); run('npm', ['install', '--no-audit', '--no-fund']); }
if (stale('player/dist/player.js', ['player/src', 'shared'])) { console.log('› Oynatıcı derleniyor…'); run('npm', ['run', 'build', '-w', 'player', '--silent']); }
if (stale('web/dist/index.html', ['web/src', 'shared'])) { console.log('› Panel derleniyor…'); run('npm', ['run', 'build', '-w', 'web', '--silent']); }

const srv = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(root, 'server/src/index.js')], { cwd: root, stdio: 'inherit' });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => srv.kill(s));
srv.on('exit', (c) => process.exit(c || 0));
