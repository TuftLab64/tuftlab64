import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/* Construit une copie publique de préproduction, sans documents ni fichiers internes. */
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'cloudflare-public');
const pages = ['ateliers-tufting', 'tapis-sur-mesure', 'creations-textiles', 'bons-cadeaux-tufting', 'guide-tufting'];
const required = ['index.html', 'sitemap.xml', ...pages.map(page => `${page}/index.html`)];
for (const path of required) {
  if (!existsSync(join(root, path))) throw new Error(`Fichier public manquant : ${path}`);
}
if (!existsSync(join(root, 'assets/gift-checkout.js'))) throw new Error('Module de paiement manquant');
if (!readFileSync(join(root, 'assets/gift-checkout.js'), 'utf8').includes("mode: 'off'")) {
  throw new Error('Les paiements doivent rester désactivés dans cette préproduction.');
}
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
function copy(path) {
  const input = join(root, path);
  const target = join(output, path);
  if (!existsSync(input)) return;
  if (lstatSync(input).isSymbolicLink()) throw new Error(`Lien symbolique refusé : ${path}`);
  mkdirSync(dirname(target), { recursive: true });
  cpSync(input, target, {
    recursive: true,
    filter: source => {
      const parts = relative(root, source).split(/[\\/]/);
      if (parts.some(part => part.startsWith('.'))) return false;
      if (lstatSync(source).isSymbolicLink()) throw new Error(`Lien symbolique refusé : ${source}`);
      return !/\.(?:env|pem|key|p12|pfx)$/i.test(source);
    }
  });
}
for (const file of required) copy(file);
copy('assets');
for (const path of ['favicon.ico','404.html','manifest.webmanifest','apple-touch-icon.png']) copy(path);
// Cette branche ne doit pas être indexée par les moteurs de recherche.
writeFileSync(join(output, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n');
writeFileSync(join(output, 'robots.txt'), 'User-agent: *\nAllow: /\n');
let count = 0;
function audit(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) audit(path);
    else {
      count++;
      if (statSync(path).size > 25 * 1024 * 1024) throw new Error(`Fichier trop volumineux : ${path}`);
    }
  }
}
audit(output);
if (count > 20000) throw new Error('Limite Cloudflare Free de fichiers dépassée.');
console.log(`Préproduction TUFTLAB prête : ${count} fichiers, paiements désactivés, noindex.`);
