#!/usr/bin/env node
// Generates es/index.html from index.html and assets/i18n/es.json. Usage: node scripts/build-es.js [site-dir]
const fs = require('fs');
const path = require('path');

const siteDir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const dictionary = JSON.parse(fs.readFileSync(path.join(siteDir, 'assets/i18n/es.json'), 'utf8'));
let html = fs.readFileSync(path.join(siteDir, 'index.html'), 'utf8');

const escapeText = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttribute = (value) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

function translate(key) {
  const value = key.split('.').reduce((node, part) => (node == null ? node : node[part]), dictionary);
  if (typeof value !== 'string') {
    throw new Error(`Missing Spanish text for "${key}"`);
  }
  return value;
}

function replaceOnce(pattern, replacement) {
  if (!pattern.test(html)) {
    throw new Error(`index.html no longer matches ${pattern}`);
  }
  html = html.replace(pattern, replacement);
}

function setAttribute(tag, name, value) {
  const pattern = new RegExp(`(\\s)${name}="[^"]*"`);
  const attribute = `${name}="${escapeAttribute(value)}"`;
  return pattern.test(tag) ? tag.replace(pattern, (match, space) => space + attribute) : tag.replace(/\s*\/?>$/, ` ${attribute}>`);
}

html = html.replace(/<[a-z][^>]*\sdata-i18n-attr="([^"]+)"[^>]*>/g, (tag, mapping) =>
  mapping.split(';').reduce((result, entry) => {
    const [name, key] = entry.split(':').map((part) => part.trim());
    return setAttribute(result, name, translate(key));
  }, tag)
);

html = html.replace(/(<([a-z][a-z0-9]*)[^>]*\sdata-i18n="([^"]+)"[^>]*>)[\s\S]*?(<\/\2>)/g, (match, open, name, key, close) => {
  const value = translate(key);
  return open + (open.includes('data-i18n-mode="html"') ? value : escapeText(value)) + close;
});

const head = dictionary.head.home;
replaceOnce(/<html lang="en">/, '<html lang="es">');
replaceOnce(/<title>[^<]*<\/title>/, () => `<title>${escapeText(head.title)}</title>`);
for (const [selector, value] of [
  ['name="description"', head.description],
  ['property="og:title"', head.ogTitle],
  ['property="og:description"', head.ogDescription],
]) {
  replaceOnce(new RegExp(`<meta ${selector} content="[^"]*"`), () => `<meta ${selector} content="${escapeAttribute(value)}"`);
}
replaceOnce(/(<link rel="canonical" href="[^"]*)"/, '$1es/"');
replaceOnce(/\s*<script id="language-redirect">[\s\S]*?<\/script>/, '');
replaceOnce(/(<meta charset="utf-8" \/>)/, '$1\n  <base href="../" />');
html = html.replace(/href="index\.html#/g, 'href="es/#');

fs.mkdirSync(path.join(siteDir, 'es'), { recursive: true });
fs.writeFileSync(path.join(siteDir, 'es/index.html'), html);
console.log(`Wrote ${path.join(siteDir, 'es/index.html')}`);
