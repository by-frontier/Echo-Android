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
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Added permissions:', missing);
}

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

const extraRes = path.join('android-extras', 'res');
const targetRes = path.join('android', 'app', 'src', 'main', 'res');
copyDirSync(extraRes, targetRes);
console.log('Copied android-extras/res into Android project.');
