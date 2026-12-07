import assert from 'node:assert/strict';
import fs from 'node:fs';

const products = JSON.parse(fs.readFileSync('data/products.json', 'utf8'));
for (const [model, size] of [
  ['CF-060', 'Wet: Top Ø 4.8 cm / Bottom Ø 3.4 cm / Height 4.6 cm'],
  ['CF-060B', 'Wet: Top Ø 4.9 cm / Bottom Ø 3.8 cm / Height 4.9 cm']
]) {
  assert.equal(products.find(product => product.model === model)?.size, size);
}
for (const prefix of ['', 'cn/']) {
  const route = `/${prefix}insights/phalaenopsis-propagation-plugs/`;
  const html = fs.readFileSync(`.${route}index.html`, 'utf8');
  assert.equal([...html.matchAll(/<h1\b/g)].length, 1);
  assert.ok(html.includes(`href="https://www.mccsgrowingmedia.com${route}"`));
  assert.ok(html.includes('hreflang="zh-CN"'));
  assert.ok(html.includes('hreflang="en"'));
  assert.ok(!html.includes('ZY-'));
  for (const match of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    const schema = JSON.parse(match[1]);
    if (schema['@type'] === 'Article') assert.equal(schema.mainEntityOfPage, `https://www.mccsgrowingmedia.com${route}`);
  }
  for (const page of [`${prefix}insights/index.html`, `${prefix}products/index.html`]) {
    assert.ok(fs.readFileSync(page, 'utf8').includes(`href="${route}"`), page);
  }
  assert.ok(fs.readFileSync('sitemap.xml', 'utf8').includes(`<loc>https://www.mccsgrowingmedia.com${route}</loc>`));
}
for (const prefix of ['', 'cn/', 'es/', 'ar/']) {
  const html = fs.readFileSync(`${prefix}products/index.html`, 'utf8');
  assert.ok(html.includes('Wet: Top Ø 4.9 cm / Bottom Ø 3.8 cm / Height 4.9 cm'));
  assert.ok(!html.includes('Orchid Propagation Plug 5.2 cm'));
}
console.log('PASS: orchid wet dimensions, bilingual guides, catalog entries, schema and sitemap.');
