const fs = require('node:fs');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const prefixes = ['', '/cn', '/es', '/ar'];
const read = route => fs.readFileSync('.'+route+'index.html','utf8');
const models = JSON.parse(fs.readFileSync('assets/model-pages.json','utf8'));
const pages = [];
for (const prefix of prefixes) {
  const about = read(prefix+'/about/');
  assert.equal((about.match(/SUPPLY WORKFLOW START/g)||[]).length,1);
  assert.ok(about.includes(`href="${prefix}/technical-evidence/"`));
  assert.ok(about.includes(`href="${prefix}/sample-shipping/"`));
  for (const route of ['/', '/products/', '/sample-shipping/', '/private-label/']) {
    const html = read(prefix+route);
    const main = html.match(/<main\b[\s\S]*?<\/main>/)[0];
    assert.ok(main.includes(`href="${prefix}/about/#supply-workflow"`),prefix+route);
    pages.push(prefix+route);
  }
  const contact = read(prefix+'/contact/');
  assert.equal((contact.match(/QUOTATION REQUIREMENTS START/g)||[]).length,1);
  assert.ok(contact.includes('https://formspree.io/f/mredrnea'));
  const catalog = read(prefix+'/products/');
  assert.equal((catalog.match(/QUOTATION ROUTE START/g)||[]).length,1);
  assert.ok(catalog.includes(`href="${prefix}/products/#productMatrix"`));
  for (const model of models) {
    const route = prefix+'/products/'+model.toLowerCase()+'/';
    const html = read(route);
    const quote = html.match(/<!-- MODEL QUOTATION START -->([\s\S]*?)<!-- MODEL QUOTATION END -->/)[1];
    assert.ok(quote.includes(`href="${prefix}/contact/#model=${model}&amp;purpose=quote"`));
    assert.ok(!/\bUSD\b|\$\d|"offers"/.test(quote));
    pages.push(route);
  }
  pages.push(prefix+'/about/',prefix+'/contact/');
}
for (const prefix of ['', '/cn']) {
  const html = read(prefix+'/products/conical-plugs/');
  assert.equal((html.match(/WORKFLOW SHORTLIST START/g)||[]).length,1);
  for (const model of ['cf-128','cf-128b','cf-3038b']) assert.ok(html.includes(`href="${prefix}/products/${model}/"`));
  pages.push(prefix+'/products/conical-plugs/');
}
function checkEditorial(dir) {
  for (const e of fs.readdirSync(dir,{withFileTypes:true})) {
    if(e.name.startsWith('.')||['assets','data','docs','scripts','output','outputs','reports','tmp'].includes(e.name))continue;
    const file = dir+'/'+e.name;
    if(e.isDirectory())checkEditorial(file);
    else if(e.name==='index.html') {
      const html = fs.readFileSync(file,'utf8');
      assert.ok(!/protected product specifications|受保护的产品规格|do not edit|developer notes/i.test(html),file);
    }
  }
}
checkEditorial('.');
const snapshot = pages.map(read);
execFileSync(process.execPath,['scripts/sync-core-buyer-journey.mjs'],{stdio:'pipe'});
execFileSync(process.execPath,['scripts/review-buyer-copy.mjs'],{stdio:'pipe'});
assert.deepEqual(pages.map(read),snapshot,'Buyer-journey generation must be idempotent');
const carnation = JSON.parse(fs.readFileSync('data/carnation-guide.json','utf8'));
for(const l of carnation.locales) {
  assert.ok(l.sourceText.length>30 && l.limits.length>30);
  assert.ok(l.modelsText.includes('CF-128B') && l.modelsText.includes('CF-3038'));
}
console.log('PASS: 4-language contextual links, 56 model quotation routes, unchanged endpoint, editorial scope and idempotence.');
