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
  throw new Error('Le module source doit rester en mode off, hors copie Cloudflare.');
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
// Les liens de paiement sont publics et exclusivement sandbox. Le module GitHub reste off.
// Ne jamais intégrer ici le tarif de décembre (150 EUR) ni un lien de production.
const sourceCheckout = readFileSync(join(root, 'assets/gift-checkout.js'), 'utf8');
const sandboxLinks = {
  complet: { cents: 18000, url: 'https://buy.stripe.com/test_eVqdR92xjfz8gZVcR3ew800' },
  initiation: { cents: 9500, url: 'https://buy.stripe.com/test_6oUcN5eg1gDc10X3gtew801' }
};
function replaceExactlyOnce(value, before, after) {
  if (value.split(before).length !== 2) throw new Error('Configuration checkout inattendue : ' + before);
  return value.replace(before, after);
}
let generatedCheckout = replaceExactlyOnce(sourceCheckout, "mode: 'off'", "mode: 'test'");
for (const [offer, { cents, url }] of Object.entries(sandboxLinks)) {
  if (!/^https:\/\/buy\.stripe\.com\/test_[A-Za-z0-9]+$/.test(url)) {
    throw new Error('Lien Stripe non sandbox : ' + offer);
  }
  generatedCheckout = replaceExactlyOnce(
    generatedCheckout,
    offer + ": { cents: " + cents + ", test: '', live: '' }",
    offer + ": { cents: " + cents + ", test: '" + url + "', live: '' }"
  );
}
writeFileSync(join(output, 'assets/gift-checkout.js'), generatedCheckout);

for (const path of ['favicon.ico','404.html','manifest.webmanifest','apple-touch-icon.png']) copy(path);
// Double protection : la copie générée porte aussi une directive HTML noindex.
for (const file of [...required.filter(path => path.endsWith('.html')), '404.html']) {
  const target = join(output, file);
  if (!existsSync(target)) continue;
  const html = readFileSync(target, 'utf8');
  const robotsMeta = /<meta\b(?=[^>]*\bname\s*=\s*(?:"robots"|'robots'|robots(?=[\s/>])))[^>]*>/gi;
  const head = /<head\b[^>]*>/i;
  if (!head.test(html)) throw new Error('En-tête HTML absent : ' + file);
  const updated = html.replace(robotsMeta, '').replace(head, match => match + '\n<meta name="robots" content="noindex, nofollow">')
    .replace(/<body\b[^>]*>/i, match => match + '<aside aria-label="Environnement de test" style="padding:10px 20px;text-align:center;background:#24211f;color:#fff;font:600 14px/1.5 system-ui,sans-serif">TUFTLAB — version de préparation janvier 2027 · Paiements de test uniquement, aucun débit réel.</aside>');
  writeFileSync(target, updated);
}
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
console.log(`Préproduction TUFTLAB prête : ${count} fichiers, paiements Stripe sandbox uniquement, noindex.`);
