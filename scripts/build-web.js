// Menyalin berkas web statis ke folder www/ (webDir Capacitor).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'www');
const files = ['index.html', 'app.js', 'style.css', 'obat-data.js', 'pesan.js', 'native.js', 'sw.js', 'manifest.webmanifest'];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'icons'), { recursive: true });
for (const f of files) fs.copyFileSync(path.join(root, f), path.join(out, f));
for (const f of fs.readdirSync(path.join(root, 'icons'))) fs.copyFileSync(path.join(root, 'icons', f), path.join(out, 'icons', f));
console.log('www/ siap:', fs.readdirSync(out).join(', '));
