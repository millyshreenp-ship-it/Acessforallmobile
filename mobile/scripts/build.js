// Copies ../web into www/ and makes it work offline inside the app. ../web is never modified.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const www = path.join(root, 'www');
const mod = (...p) => path.join(root, 'node_modules', ...p);

fs.rmSync(www, { recursive: true, force: true });
fs.cpSync(path.join(root, '..', 'web'), www, { recursive: true, filter: s => !s.endsWith('.md') });
// The marketing landing page is not part of the app: launch straight into the app screen.
for (const f of ['landing.css', 'landing.js']) fs.rmSync(path.join(www, f), { force: true });
fs.writeFileSync(path.join(www, 'index.html'),
  '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
  '<title>AccessForAll</title><script>location.replace("app/index.html" + location.hash);</script></head>' +
  '<body><a href="app/index.html">Open AccessForAll</a></body></html>\n');
const vendor = path.join(www, 'vendor');
fs.mkdirSync(vendor, { recursive: true });
fs.copyFileSync(mod('axe-core', 'axe.min.js'), path.join(vendor, 'axe.min.js'));
for (const f of ['native.js', 'mobile.css', 'shell.js']) fs.copyFileSync(path.join(root, 'src', f), path.join(vendor, f));

const fonts = {
  'atkinson-hyperlegible': ['400', '700', '400-italic'],
  'bricolage-grotesque': ['700', '800'],
  'ibm-plex-mono': ['500', '600']
};
let css = '';
for (const [name, weights] of Object.entries(fonts)) {
  fs.cpSync(mod('@fontsource', name, 'files'), path.join(vendor, name, 'files'), {
    recursive: true,
    filter: s => !path.extname(s) || /latin(-ext)?-\d/.test(path.basename(s))
  });
  for (const w of weights) {
    css += fs.readFileSync(mod('@fontsource', name, `${w}.css`), 'utf8')
      .replace(/@font-face\s*{[^}]*}/g, block => /latin(-ext)?-\d/.test(block) ? block : '')
      .replace(/url\(\.\/files\//g, `url(${name}/files/`);
  }
}
fs.writeFileSync(path.join(vendor, 'fonts.css'), css);

// Offline text recognition for the camera reader.
for (const f of ['reader.html', 'reader.js']) fs.copyFileSync(path.join(root, 'src', f), path.join(www, 'app', f));
const ocr = path.join(vendor, 'ocr');
fs.mkdirSync(ocr);
for (const f of ['tesseract.min.js', 'worker.min.js']) fs.copyFileSync(mod('tesseract.js', 'dist', f), path.join(ocr, f));
for (const f of fs.readdirSync(mod('tesseract.js-core'))) {
  if (f.endsWith('lstm.wasm.js')) fs.copyFileSync(mod('tesseract.js-core', f), path.join(ocr, f));
}
// stored unzipped: the Android build renames .gz assets
fs.writeFileSync(path.join(ocr, 'eng.traineddata'),
  require('zlib').gunzipSync(fs.readFileSync(mod('@tesseract.js-data', 'eng', '4.0.0_best_int', 'eng.traineddata.gz'))));

// In the app the API is never the app's own address.
const config = path.join(www, 'app', 'config.js');
const before = fs.readFileSync(config, 'utf8');
if (!before.includes('var served = ')) throw new Error('config.js changed; update build.js');
fs.writeFileSync(config, before.replace('var served = ', 'var served = !(window.Capacitor && window.Capacitor.isNativePlatform()) && '));

{
  const file = path.join(www, 'app', 'index.html');
  let html = fs.readFileSync(file, 'utf8')
    .replace(/<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\s*/g, '')
    .replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/axe-core\/[^"]*/g, '../vendor/axe.min.js');
  html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">')
    .replace('</head>', `<link rel="stylesheet" href="../vendor/fonts.css">\n<link rel="stylesheet" href="../vendor/mobile.css">\n<script>document.documentElement.classList.add('afa-app', 'afa-home');</script>\n<script src="../vendor/native.js"></script>\n</head>`)
    .replace('</body>', '<script src="../vendor/shell.js"></script>\n</body>');
  if (/fonts\.googleapis|cdnjs/.test(html.replace(/<a [^>]*>/g, ''))) throw new Error('online dependency left in app/index.html');
  fs.writeFileSync(file, html);
}
console.log('www/ built');
