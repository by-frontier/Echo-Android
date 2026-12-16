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

const gradlePath = path.join('android', 'app', 'build.gradle');
if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  const buildNum = parseInt(process.env.ECHO_BUILD_NUM || '1', 10) || 1;
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${buildNum}`);
  gradle = gradle.replace(/versionName\s+["'][^"']+["']/, `versionName "1.0.${buildNum}"`);

  const keystorePath = path.join('android', 'app', 'echo-release.keystore');
  if (fs.existsSync(keystorePath) && !gradle.includes('signingConfigs')) {
    gradle = gradle.replace(
      /buildTypes\s*\{/,
      `signingConfigs {\n        debug {\n            storeFile file('echo-release.keystore')\n            storePassword 'EchoFrontier2026!'\n            keyAlias 'echo-key'\n            keyPassword 'EchoFrontier2026!'\n            v1SigningEnabled true\n            v2SigningEnabled true\n        }\n    }\n    buildTypes {\n        debug {\n            signingConfig signingConfigs.debug\n        }`
    );
  }
  fs.writeFileSync(gradlePath, gradle, 'utf8');
  console.log(`Patched build.gradle (versionCode=${buildNum}, versionName=1.0.${buildNum}).`);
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

const targetRes = path.join('android', 'app', 'src', 'main', 'res');

// Remove any default Capacitor launcher foreground/background PNGs & XMLs
for (const sub of fs.readdirSync(targetRes)) {
  if (sub.startsWith('mipmap-') || sub.startsWith('drawable-')) {
    const dir = path.join(targetRes, sub);
    for (const f of fs.readdirSync(dir)) {
      if (f.includes('ic_launcher')) {
        fs.rmSync(path.join(dir, f), { force: true });
      }
    }
  }
}

// Copy our custom mipmap-* PNGs, raw/alarm_sound.wav, and drawable/ic_stat_echo.xml
const extraRes = path.join('android-extras', 'res');
copyDirSync(extraRes, targetRes);

// Also write full Android Adaptive Icon (v26+) with #f4fdf7 background, #0c4a6e frame, #16a34a outline, and cyan // foreground
const drawableDir = path.join(targetRes, 'drawable');
fs.mkdirSync(drawableDir, { recursive: true });

fs.writeFileSync(
  path.join(drawableDir, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path android:fillColor="#f4fdf7" android:pathData="M0,0h108v108h-108z" />
</vector>
`,
  'utf8'
);

fs.writeFileSync(
  path.join(drawableDir, 'ic_launcher_foreground.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#00000000"
        android:strokeColor="#0c4a6e"
        android:strokeWidth="2.6"
        android:pathData="M39,30 L69,30 A9,9 0 0 1 78,39 L78,69 A9,9 0 0 1 69,78 L39,78 A9,9 0 0 1 30,69 L30,39 A9,9 0 0 1 39,30 Z" />
    <path
        android:fillColor="#16a34a"
        android:strokeColor="#16a34a"
        android:strokeWidth="1.6"
        android:strokeLineJoin="miter"
        android:pathData="M45,41 L51.5,41 L46.5,67 L40,67 Z" />
    <path
        android:fillColor="#16a34a"
        android:strokeColor="#16a34a"
        android:strokeWidth="1.6"
        android:strokeLineJoin="miter"
        android:pathData="M58.5,41 L65,41 L60,67 L53.5,67 Z" />
    <path
        android:fillColor="#0ea5e9"
        android:pathData="M45,41 L51.5,41 L46.5,67 L40,67 Z" />
    <path
        android:fillColor="#0ea5e9"
        android:pathData="M58.5,41 L65,41 L60,67 L53.5,67 Z" />
</vector>
`,
  'utf8'
);

const anydpiDir = path.join(targetRes, 'mipmap-anydpi-v26');
fs.mkdirSync(anydpiDir, { recursive: true });
const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`;
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveXml, 'utf8');
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveXml, 'utf8');

console.log('Patched AndroidManifest, build.gradle, Adaptive Icon, and custom resources.');
