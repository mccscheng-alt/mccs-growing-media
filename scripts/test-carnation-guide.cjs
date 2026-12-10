const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'data/carnation-guide.json'), 'utf8'));
assert.ok(fs.readFileSync(path.join(root,'assets/carnation-guide.css'),'utf8').includes('.carnation-entry h2 a{display:block}'), 'Wrapped RTL entry headings need a continuous click area');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'mccs-carnation-'));
assert.ok(path.resolve(temp).startsWith(path.resolve(os.tmpdir()) + path.sep));
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const file = (base, route) => path.join(base, route.replace(/^\//, ''), 'index.html');
const normalize = text => text.replace(/\r\n/g, '\n');
function copy(relative) {
  const target = path.join(temp, relative);
  fs.mkdirSync(path.dirname(target), {recursive:true});
  fs.copyFileSync(path.join(root, relative), target);
}
try {
  for (const name of ['scripts/sync-carnation-guide.mjs','data/carnation-guide.json','assets/language-routes.json']) copy(name);
  for (const l of config.locales) {
    for (const route of [`${l.prefix}/insights/`, `${l.prefix}/insights/cutting-propagation-root-observations/`]) copy(path.relative(root,file(root,route)));
  }
  const run = () => execFileSync(process.execPath, ['scripts/sync-carnation-guide.mjs'], {cwd:temp,stdio:'pipe'});
  run();
  const first = [];
  const sitemap = fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
  for (const l of config.locales) {
    const route = `${l.prefix}/insights/${config.slug}/`;
    const target = file(temp,route);
    const html = fs.readFileSync(target,'utf8');
    assert.equal((html.match(/<h1>/g)||[]).length,1);
    assert.ok(html.includes(`lang="${l.lang}" dir="${l.dir}"`));
    assert.ok(html.includes(`rel="canonical" href="https://www.mccsgrowingmedia.com${route}"`));
    assert.ok(html.includes(`width="${config.width}" height="${config.height}"`));
    assert.ok(html.includes(`alt="${l.alt}"`));
    assert.ok(html.includes(`href="${l.prefix}/contact/#quoteForm"`));
    assert.ok(html.includes(escape(l.sourceText)) && html.includes(escape(l.limits)));
    assert.ok(html.includes('name="twitter:card"') && html.includes('property="og:image:alt"'));
    assert.equal((html.match(/googletagmanager.com\/gtag\/js/g)||[]).length,1);
    assert.ok(html.includes('G-GLM9JS10QN'));
    assert.ok(html.indexOf('id="mccs-consent-default"') < html.indexOf('googletagmanager.com'));
    assert.ok(!/undefined|"offers"|"aggregateRating"|"review"|formspree\.io/.test(html));
    const graph = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m=>JSON.parse(m[1])['@graph']||[]);
    assert.equal(graph.find(s=>s['@type']==='Article').citation,config.source);
    assert.equal(graph.find(s=>s['@type']==='Article').datePublished,config.date);
    assert.equal(graph.find(s=>s['@type']==='FAQPage').mainEntity.length,3);
    assert.equal(graph.find(s=>s['@type']==='Organization').legalName,'Guangzhou Chengfeng Trading Co., Ltd.');
    for (const x of config.locales) assert.ok(html.includes(`hreflang="${x.lang}" href="https://www.mccsgrowingmedia.com${x.prefix}/insights/${config.slug}/"`));
    assert.ok(sitemap.includes(`<loc>https://www.mccsgrowingmedia.com${route}</loc>`));
    for (const match of html.matchAll(/(?:href|src)="(\/[^"#]*)(?:#[^"]*)?"/g)) {
      const asset = new URL(match[1], 'https://www.mccsgrowingmedia.com').pathname;
      const target = asset.endsWith('/') ? file(root,asset) : path.join(root,asset.slice(1));
      assert.ok(fs.existsSync(target), `${route}: missing ${asset}`);
    }
    for (const url of [route, `${l.prefix}/insights/`]) {
      const generated = file(temp,url);
      assert.equal(normalize(fs.readFileSync(generated,'utf8')),normalize(fs.readFileSync(file(root,url),'utf8')),`Stale ${url}`);
      first.push([generated,fs.readFileSync(generated,'utf8')]);
    }
    assert.equal((fs.readFileSync(file(temp,`${l.prefix}/insights/`),'utf8').match(/<!-- carnation-guide:start -->/g)||[]).length,1);
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(temp,'assets/language-routes.json'),'utf8'));
  for (const l of config.locales) assert.equal(manifest[`${l.prefix}/insights/${config.slug}/`].length,4);
  run();
  for (const [file,before] of first) assert.equal(fs.readFileSync(file,'utf8'),before,`Non-idempotent ${file}`);
  console.log('PASS: carnation EN/CN/ES/AR facts, photo, buyer links, consent, schema, sitemap, language routes and idempotence.');
} finally { fs.rmSync(temp,{recursive:true,force:true}); }
