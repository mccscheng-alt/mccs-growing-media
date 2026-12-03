const fs = require('node:fs');
const assert = require('node:assert/strict');
const models = JSON.parse(fs.readFileSync('assets/model-pages.json'));
const products = JSON.parse(fs.readFileSync('data/products.json'));
assert.equal(products.length, 29);
assert.equal(new Set(products.map(p => p.model)).size, 29);
assert.equal(models.length, 14);
const manifest = JSON.parse(fs.readFileSync('assets/language-routes.json'));
const sitemap = fs.readFileSync('sitemap.xml', 'utf8');
for (const model of models) {
  const product = products.find(p => p.model === model);
  assert.ok(fs.existsSync(product.image));
  for (const prefix of ['', '/cn', '/es', '/ar']) {
    const route = prefix + '/products/' + product.slug + '/';
    const html = fs.readFileSync('.' + route + 'index.html', 'utf8');
    assert.equal((html.match(/<h1>/g) || []).length, 1);
    assert.ok(html.includes('href="https://www.mccsgrowingmedia.com' + route + '"'));
    assert.ok(html.includes('hreflang="en"') && html.includes('hreflang="zh-CN"'));
    assert.ok(sitemap.includes('<loc>https://www.mccsgrowingmedia.com' + route + '</loc>'));
    assert.equal(manifest[route].length, 4);
    assert.ok(html.includes('hreflang="es"') && html.includes('hreflang="ar"'));
    if (prefix === '/ar') assert.ok(html.includes('dir="rtl"'));
    assert.ok(html.includes('/contact/#model=' + model));
    assert.ok(!/USD|\$0\.|"offers"|"aggregateRating"|"review"/.test(html), route);
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    assert.equal(schemas.find(s => s['@type'] === 'Product').sku, model);
  }
}
const p = products.find(p => p.model === 'CF-2735');
assert.equal(p.size, 'Top Ø 2.7 cm / Bottom Ø 2.3 cm / Height 3.5 cm');
assert.ok(p.trayFit.includes('180-cell'));
assert.ok(!/split tissue-culture plug|A split 128-cell/.test(JSON.stringify(products)));
assert.equal((sitemap.match(/<image:image>/g) || []).length, 56);
console.log('PASS: 29 unique models, 56 detail pages in four languages, reciprocal routes, image sitemap, no public prices.');
