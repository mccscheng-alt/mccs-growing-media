const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const source = fs.readFileSync('assets/model-navigation.js', 'utf8');
const models = JSON.parse(fs.readFileSync('assets/model-pages.json', 'utf8'));
const locales = JSON.parse(fs.readFileSync('assets/model-card-locales.json', 'utf8'));

function element(tagName) {
  return {
    tagName, children: [], textContent: '',
    appendChild(child) { this.children.push(child); },
    prepend(child) { this.children.unshift(child); },
    setAttribute(name, value) { this[name] = value; },
    getAttribute(name) { return this[name]; }
  };
}

async function check(lang, search, hash, expected, initialMessage = '', projectChoice) {
  const prefix = lang === 'en' ? '' : '/' + (lang === 'zh-CN' ? 'cn' : lang);
  const form = element('FORM');
  const message = { value: initialMessage };
  const application = {selectedIndex: 0, options: ['Hydroponic growing','Private label retail pack','Empaque retail de marca privada'].map(value => ({value}))};
  let scrolled = false;
  form.scrollIntoView = () => { scrolled = true; };
  const subject = {value:'Sample Request'};
  const submit = element('BUTTON');
  form.querySelector = selector => ({'[name="application"]':application,'[name="message"]':message, '[name="_subject"]':subject, 'button[type="submit"]':submit})[selector];
  const links = ['', '/cn', '/es', '/ar'].map(prefix => {
    const link = element('A');
    link.href = prefix + '/contact/';
    return link;
  });
  const external = element('A');
  external.href = 'https://example.com/contact/';
  links.push(external);
  vm.runInNewContext(source, {
    document: {
      documentElement: { lang },
      getElementById: id => id === 'quoteForm' ? form : null,
      createElement: element,
      querySelectorAll: () => links
    },
    location: { search, hash, origin: 'https://www.mccsgrowingmedia.com' },
    URL, URLSearchParams,
    fetch: async url => ({ ok: true, json: async () => url.includes('model-pages.json') ? models : locales })
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(application.value, projectChoice);
  assert.equal(scrolled, Boolean(projectChoice));
  assert.equal(Boolean(message.placeholder), Boolean(projectChoice));
  const fields = form.children.filter(child => child.name === 'requested_model');
  if (!expected) {
    assert.equal(fields.length, 0);
    assert.equal(message.value, initialMessage);
    assert.equal(links[0].href, '/contact/');
    return;
  }
  assert.equal(fields.length, 1);
  assert.equal(fields[0].value, expected);
  const quotation = new URLSearchParams(hash.slice(1)).get('purpose') === 'quote';
  const purpose = form.children.find(child => child.name === 'request_type');
  assert.equal(purpose?.value, quotation ? 'quotation' : undefined);
  assert.equal(subject.value, quotation ? 'MCCS Quotation Request: ' + expected : 'Sample Request');
  assert.equal(submit.textContent, quotation ? {en:'Request Quote','zh-CN':'提交报价请求',es:'Solicitar cotización',ar:'طلب عرض سعر'}[lang] : '');
  assert.equal(form.children[0].children[0].href, prefix + '/products/' + expected.toLowerCase() + '/');
  assert.equal(form.children[0].children[0].textContent, expected);
  if (quotation && !initialMessage) {
    assert.ok(message.value.includes(expected));
    assert.ok(!message.value.includes('undefined'));
    assert.ok(message.value.includes({en:'Please quote', 'zh-CN':'请提供', es:'Solicito una oferta', ar:'أطلب عرض سعر'}[lang]));
  } else assert.equal(message.value, initialMessage || (locales[lang]?.inquiry || (lang === 'zh-CN'
    ? '我想了解 {model} 的样品与适配。作物：\n穴盘或支撑件：\n目的地：\n预计数量：'
    : 'Please help me evaluate {model}.\nCrop:\nTray or holder:\nDestination:\nExpected quantity:')).replace('{model}', expected));
  for (const link of links.slice(0, 4)) assert.equal(new URL(link.href, 'https://www.mccsgrowingmedia.com').hash, '#model=' + expected + (quotation ? '&purpose=quote' : ''));
  assert.equal(external.href, 'https://example.com/contact/');
}

async function checkImages(lang) {
  const prefix = lang === 'en' ? '' : '/' + (lang === 'zh-CN' ? 'cn' : lang);
  let imageLink;
  let rerender;
  const heading = element('H2');
  heading.textContent = 'CF-128';
  heading.querySelector = () => heading.children[0];
  heading.replaceChildren = child => { heading.children = [child]; };
  const image = element('IMG');
  image.closest = () => imageLink;
  image.replaceWith = link => { imageLink = link; };
  const card = { id: 'cf-128', querySelector: selector => ({h2: heading, img: image})[selector], querySelectorAll: () => [] };
  const grid = { querySelectorAll: () => [card] };
  vm.runInNewContext(source, {
    document: {
      documentElement: { lang },
      getElementById: id => id === 'productMatrix' ? grid : null,
      createElement: element
    },
    location: { search: '', hash: '' }, URLSearchParams,
    MutationObserver: class { constructor(callback) { rerender = callback; } observe() {} },
    fetch: async url => ({ ok: true, json: async () => url.includes('model-pages.json') ? models : locales })
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(imageLink.href, prefix + '/products/cf-128/');
  assert.ok(imageLink['aria-label'].includes('CF-128'));
  assert.equal(imageLink.children[0], image);
  const originalLink = imageLink;
  rerender();
  assert.equal(imageLink, originalLink, 'Re-render must not nest image links');
}

(async () => {
  for (const lang of ['en', 'zh-CN', 'es', 'ar']) {
    await checkImages(lang);
    await check(lang, '?utm_source=price_list&utm_medium=pdf', '#model=CF-128B', 'CF-128B');
    await check(lang, '?utm_source=price_list&utm_medium=qr', '#model=CF-2735', 'CF-2735');
    await check(lang, '?utm_source=price_list&utm_medium=pdf', '#model=CF-128B&purpose=quote', 'CF-128B');
    await check(lang, '', '#model=CF-128B&purpose=quote', 'CF-128B', 'Buyer-entered quotation requirements');
    await check(lang, '?model=CF-060', '', 'CF-060');
    await check(lang, '?model=CF-060', '#model=CF-128', 'CF-060');
    await check(lang, '?model=unknown', '#model=CF-128', 'CF-128');
    await check(lang, '', '#model=CF-128', 'CF-128', 'Buyer-entered requirements');
    await check(lang, '?utm_source=price_list', '#model=unknown', null);
    await check(lang, '?model=%3Cscript%3E', '#model=unknown', null);
    await check(lang, '', '', null);
  }
  await check('en', '', '#project=oem', null, '', 'Private label retail pack');
  await check('es', '', '#project=oem', null, '', 'Empaque retail de marca privada');
  await check('en', '', '#project=hydroponics', null, '', 'Hydroponic growing');
  await check('en', '', '#project=oem', null, 'Existing text');
  await check('en', '', '#project=oem&model=CF-060', 'CF-060');
  await check('en', '', '#project=unknown', null);
  console.log('PASS: 50 four-language inquiry cases; campaign/hash coexistence, quotation intent, model priority, allowlist, buyer text and language links.');
  console.log('PASS: four-language catalog image links remain accessible and stable after re-render.');
})().catch(error => { console.error(error); process.exitCode = 1; });
