const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('assets/mobile-ux.js', 'utf8');
const origin = 'https://www.mccsgrowingmedia.com';

function harness(lang = 'en', analyticsThrows = false) {
  const events = [];
  let click;
  const document = {
    readyState: 'complete', documentElement: { lang },
    querySelector: () => null, querySelectorAll: () => [], getElementById: () => null,
    addEventListener(type, callback) { if (type === 'click') click = callback; }
  };
  const window = {
    location: { origin, pathname: '/products/' },
    gtag(...args) {
      if (analyticsThrows) throw new Error('Blocked analytics');
      events.push(args);
    }
  };
  vm.runInNewContext(source, {
    document, window, URL, URLSearchParams,
    fetch: () => Promise.reject(new Error('Optional manifest offline'))
  });
  return {
    events, window,
    click(href, location = 'content', defaultPrevented = false) {
      const link = {
        href: new URL(href, origin).href,
        getAttribute: () => href,
        closest: selector => (location === 'header' && selector === '.site-header') ||
          (location === 'footer' && selector === '.site-footer') ? {} : null,
        classList: { contains: name => location === 'floating' && name === 'whatsapp-float' }
      };
      click({ defaultPrevented, target: { closest: () => link } });
    }
  };
}

for (const [lang, prefix] of [['en', ''], ['zh-CN', '/cn'], ['es', '/es'], ['ar', '/ar']]) {
  const h = harness(lang);
  h.click(prefix + '/products/cf-128b/?utm_source=private#note', 'content');
  assert.equal(h.events[0][1], 'model_detail_click');
  assert.equal(h.events[0][2].product_model, 'CF-128B');
  assert.equal(h.events[0][2].site_language, lang.toLowerCase());
  h.click(prefix + '/sample-shipping/', 'header');
  assert.equal(h.events[1][1], 'sample_shipping_click');
  assert.equal(h.events[1][2].link_location, 'header');
  h.click(prefix + '/contact/#model=CF-128', 'footer');
  assert.equal(h.events[2][1], 'contact_cta_click');
  h.click('https://wa.me/861234567890?text=Private%20buyer%20message', 'floating');
  assert.equal(h.events[3][1], 'whatsapp_click');
  assert.equal(h.events[3][2].link_location, 'floating');
  assert.ok(!JSON.stringify(h.events).match(/861234567890|Private|utm_source|#note/));
  assert.ok(h.events.every(event => event[1] !== 'generate_lead'));
}

const h = harness();
h.click('https://api.whatsapp.com/send?phone=123&text=Secret');
assert.equal(h.events.length, 1);
for (const href of ['https://wa.me.evil.example/123', 'https://evil.example/products/cf-128/',
  'http://wa.me/123', '/products/', '/products/#cf-128', '/products/private-name/',
  'https://api.whatsapp.com/not-send']) h.click(href);
assert.equal(h.events.length, 1, 'Ignore unrelated or lookalike destinations.');
h.click('/products/cf-128/', 'content', true);
assert.equal(h.events.length, 1, 'Respect cancelled navigation.');
h.click('mailto:sales@example.com');
h.click('tel:+12345');
h.click('/docs/specs.pdf?email=private@example.com#secret');
assert.deepEqual(h.events.slice(1).map(event => event[1]), ['email_click', 'phone_click', 'resource_download']);
assert.equal(h.events.at(-1)[2].link_url, origin + '/docs/specs.pdf');
const blocked = harness('en', true);
assert.doesNotThrow(() => blocked.click('https://wa.me/123'));
assert.doesNotThrow(() => blocked.click('/products/cf-128/'));
delete blocked.window.gtag;
assert.doesNotThrow(() => blocked.click('/sample-shipping/'));
console.log('PASS: four-language buyer events, privacy, cancelled links and unavailable analytics.');
