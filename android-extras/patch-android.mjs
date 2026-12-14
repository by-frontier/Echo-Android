import fs from 'fs';
import path from 'path';

const manifestPath = path.join('android', 'app', 'src', 'main', 'AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');

const permissions = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.USE_EXACT_ALARM',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.WAKE_LOCK',
  'android.permission.VIBRATE',
  'android.permission.RECORD_AUDIO'
];

const missing = permissions.filter(p => !manifest.includes(p));
if (missing.length) {
  const tags = missing.map(p => `    <uses-permission android:name="${p}" />`).join('\n');
  manifest = manifest.replace('<application', `${tags}\n\n    <application`);
  console.log('Added permissions:', missing);
}

if (!manifest.includes('android.speech.RecognitionService')) {
  const queriesBlock = `    <queries>\n        <intent>\n            <action android:name="android.speech.RecognitionService" />\n        </intent>\n    </queries>\n\n`;
  manifest = manifest.replace('<application', `${queriesBlock}    <application`);
  console.log('Added RecognitionService <queries> block.');
}

fs.writeFileSync(manifestPath, manifest, 'utf8');

function copyDirSync(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

const targetRes = path.join('android', 'app', 'src', 'main', 'res');
const anydpiDir = path.join(targetRes, 'mipmap-anydpi-v26');
if (fs.existsSync(anydpiDir)) {
  fs.rmSync(anydpiDir, { recursive: true, force: true });
  console.log('Removed default mipmap-anydpi-v26 adaptive icon.');
}

const extraRes = path.join('android-extras', 'res');
copyDirSync(extraRes, targetRes);
console.log('Copied android-extras/res into Android project.');
