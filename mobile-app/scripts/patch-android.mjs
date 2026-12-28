import fs from 'node:fs';
import path from 'node:path';

const appRoot = process.cwd();
const manifestPath = path.join(appRoot, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');

if (!fs.existsSync(manifestPath)) {
  throw new Error(`AndroidManifest.xml not found at ${manifestPath}`);
}

let xml = fs.readFileSync(manifestPath, 'utf8');

// Ensure cleartext traffic is enabled for local office Wi-Fi HTTP sync (http://192.168.x.x:3000)
if (!xml.includes('android:usesCleartextTraffic')) {
  xml = xml.replace('<application', '<application\n        android:usesCleartextTraffic="true"');
}

// Ensure camera permission exists for the 1-tap QR code scanner
if (!xml.includes('android.permission.CAMERA')) {
  xml = xml.replace(
    '</manifest>',
    '    <uses-permission android:name="android.permission.CAMERA" />\n    <uses-feature android:name="android.hardware.camera" android:required="false" />\n</manifest>'
  );
}

// Ensure INTERNET permission exists
if (!xml.includes('android.permission.INTERNET')) {
  xml = xml.replace(
    '</manifest>',
    '    <uses-permission android:name="android.permission.INTERNET" />\n</manifest>'
  );
}

fs.writeFileSync(manifestPath, xml, 'utf8');
console.log('Patched AndroidManifest.xml (cleartext Wi-Fi + camera permission).');

// Copy real app icon into Android mipmap folders
const icon512 = path.resolve(appRoot, '..', 'public', 'icons', 'icon-512.png');
const icon192 = path.resolve(appRoot, '..', 'public', 'icons', 'icon-192.png');
const resDir = path.join(appRoot, 'android', 'app', 'src', 'main', 'res');

if (fs.existsSync(icon512) && fs.existsSync(resDir)) {
  const dirs = [
    ['mipmap-mdpi', icon192],
    ['mipmap-hdpi', icon192],
    ['mipmap-xhdpi', icon192],
    ['mipmap-xxhdpi', icon512],
    ['mipmap-xxxhdpi', icon512],
  ];
  for (const [folder, src] of dirs) {
    const targetDir = path.join(resDir, folder);
    if (!fs.existsSync(targetDir)) continue;
    for (const name of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
      fs.copyFileSync(src, path.join(targetDir, name));
    }
  }
  console.log('Copied app icons to Android mipmap folders.');
}

// Ensure versionCode & versionName increment cleanly on every CI build
// and wire optional permanent release keystore signing when provided by env vars.
const buildGradlePath = path.join(appRoot, 'android', 'app', 'build.gradle');
if (fs.existsSync(buildGradlePath)) {
  let gradle = fs.readFileSync(buildGradlePath, 'utf8');
  const verCode = Math.max(1, Number(process.env.MOBILE_VERSION_CODE || 1));
  const verName = String(process.env.MOBILE_VERSION || '1.0.0').replace(/^v/, '');

  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${verCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${verName}"`);

  if (
    process.env.ANDROID_KEYSTORE_PATH &&
    process.env.ANDROID_KEYSTORE_PASSWORD &&
    process.env.ANDROID_KEY_ALIAS &&
    process.env.ANDROID_KEY_PASSWORD &&
    !gradle.includes('signingConfigs {')
  ) {
    const signingBlock = `
    signingConfigs {
        release {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("ANDROID_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_KEY_PASSWORD")
        }
    }
`;
    gradle = gradle.replace('buildTypes {', `${signingBlock}\n    buildTypes {`);
    gradle = gradle.replace(
      /(buildTypes\s*\{\s*release\s*\{)/,
      '$1\n            signingConfig signingConfigs.release'
    );
    console.log('Wired permanent release signing config into app/build.gradle.');
  }

  fs.writeFileSync(buildGradlePath, gradle, 'utf8');
  console.log(`Updated app/build.gradle versionCode=${verCode}, versionName="${verName}".`);
}

