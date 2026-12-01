// APK derleme: npm run apk  (isteğe bağlı: npm run apk -- http://192.168.1.10:3000  → sunucu adresi gömülür)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const android = path.join(root, 'android');
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || ['/opt/android-sdk', path.join(process.env.HOME || '', 'Android/Sdk'), path.join(process.env.LOCALAPPDATA || '', 'Android/Sdk')].find((p) => p && fs.existsSync(p));
if (!sdk) { console.error('Android SDK bulunamadı. ANDROID_HOME değişkenini ayarlayın.'); process.exit(1); }
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });

run('npm', ['run', 'build', '-w', 'player'], { cwd: root, shell: process.platform === 'win32' });
const ks = path.join(android, 'keystore.jks');
if (!fs.existsSync(ks)) // imza anahtarı bir kez üretilir; güncellemelerin kurulabilmesi için bu dosyayı saklayın
  run('keytool', ['-genkeypair', '-keystore', ks, '-storepass', 'xprince-player', '-keypass', 'xprince-player', '-alias', 'player', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-dname', 'CN=XPrince Player']);
const url = process.argv[2];
const gradle = fs.existsSync(path.join(android, 'gradlew')) ? path.join(android, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew') : 'gradle';
run(gradle, ['assembleRelease', '-q', ...(url ? ['-PserverUrl=' + url] : [])], { cwd: android, env: { ...process.env, ANDROID_HOME: sdk }, shell: process.platform === 'win32' });
console.log('\nAPK hazır: android/app/build/outputs/apk/release/xprince-player.apk');
