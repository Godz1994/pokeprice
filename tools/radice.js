// Scrive nella cartella principale i tre file che avviano l'app da app/ (index.html, manifest.webmanifest, sw.js).
// Servono finché GitHub Pages è su "Deploy from a branch": pubblica la cartella principale, non app/. Con "GitHub Actions"
// va online solo app/ e questi file non vengono usati. L'indirizzo del sito e i dati salvati sono gli stessi in tutti e due i casi.
// Uso: node tools/radice.js   (dopo ogni modifica a app/index.html, app/sw.js o al manifest; i test controllano che siano uguali)
const fs = require('fs'), path = require('path');
function build(root) {
  const rd = (f) => fs.readFileSync(path.join(root, 'app', f), 'utf8').replace(/\r\n/g, '\n');
  const local = /^(style\.css|lib\.js|town\.js|ja-data\.js|ja\.js|app\.js|icon-\d+\.png)$/;
  return {
    'index.html': rd('index.html').replace(/(src|href)="([^"]+)"/g, (m, a, u) => (local.test(u) ? `${a}="app/${u}"` : m)),
    'manifest.webmanifest': rd('manifest.webmanifest').replace(/"src": "/g, '"src": "app/'),
    'sw.js': rd('sw.js').replace(/const SHELL = \[([^\]]*)\]/, (m, l) => `const SHELL = [${l.replace(/'([^']+)'/g, (q, u) => (local.test(u) ? `'app/${u}'` : q))}]`),
  };
}
module.exports = { build };
if (require.main === module) { const root = path.join(__dirname, '..'), out = build(root); for (const f in out) { fs.writeFileSync(path.join(root, f), out[f]); console.log('scritto', f); } }
