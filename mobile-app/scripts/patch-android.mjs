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
