import fs from 'node:fs';
import path from 'node:path';

const origin = 'https://www.mccsgrowingmedia.com';
const slug = 'phalaenopsis-propagation-plugs';
const copy = JSON.parse(fs.readFileSync('data/orchid-locales.json', 'utf8'));
const locales = [
  {lang:'en', prefix:'', label:'EN'}, {lang:'zh-CN', prefix:'/cn', label:'中文'},
  {lang:'es', prefix:'/es', label:'ES'}, {lang:'ar', prefix:'/ar', label:'AR'}
];
const route = l => `${l.prefix}/insights/${slug}/`;
const file = r => '.' + r + 'index.html';
const escape = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const required = (html, re, label) => { const m = html.match(re); if (!m) throw Error('Missing ' + label); return m[0]; };
const homepage = fs.readFileSync('index.html','utf8');
const tracking = required(homepage, /<script id="mccs-consent-default">[\s\S]*?gtag\('config','G-[A-Z0-9]+'\);<\/script>/, 'current tracking');
function findOperator(value) {
  if (!value || typeof value !== 'object') return null;
  if (value['@type']==='Organization' && value.legalName) return value;
  return Object.values(value).map(findOperator).find(Boolean);
}
const operator = [...homepage.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
  .map(m=>findOperator(JSON.parse(m[1]))).find(Boolean);
if (!operator) throw Error('Missing approved site operator');
const alternates = locales.map(l => `<link rel="alternate" hreflang="${l.lang}" href="${origin}${route(l)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${origin}${route(locales[0])}">`;
const switcher = lang => '<div class="language-switcher" aria-label="Language">' + locales.map(l => `<a href="${route(l)}" lang="${l.lang}"${l.lang === lang ? ' aria-current="page"' : ''}>${l.label}</a>`).join('') + '</div>';
const image = (src, alt, width, height, eager=false) => `<img src="/${src}" alt="${escape(alt)}" width="${width}" height="${height}" loading="${eager?'eager':'lazy'}"${eager?' fetchpriority="high"':''} decoding="async">`;

for (const l of locales) {
  const target = file(route(l));
  let html;
  if (l.lang === 'es' || l.lang === 'ar') {
    const c = copy[l.lang];
    const template = fs.readFileSync(`${l.prefix.slice(1)}/insights/strawberry-runner-propagation-plugs/index.html`,'utf8');
    const header = required(template, /<header\b[\s\S]*?<\/header>/, 'localized header').replace(/<div[^>]*class="language-switcher"[^>]*>[\s\S]*?<\/div>/, switcher(l.lang));
    const footer = required(template, /<footer\b[\s\S]*?<\/footer>/, 'localized footer');
    const figures = ['assets/application-records/web/orchid-nursery-batch.jpg','assets/application-records/web/orchid-tray-establishment.jpg','assets/application-records/web/orchid-transparent-cup-roots.jpg'];
    const figure = (i, w, h, eager=false) => `<figure>${image(figures[i],c.captions[i],w,h,eager)}<figcaption>${escape(c.captions[i])}</figcaption></figure>`;
    const rows = [['CF-060',48,34,46],['CF-060B',49,38,49]].map(([model,...dims])=>`<tr><th scope="row"><a href="${l.prefix}/products/${model.toLowerCase()}/"><bdi>${model}</bdi></a></th>${dims.map(n=>`<td dir="ltr">${n} mm</td>`).join('')}</tr>`).join('');
    const modelFigures = ['CF-060','CF-060B'].map(model=>`<figure><a href="${l.prefix}/products/${model.toLowerCase()}/">${image(`assets/products/${model}-factory.webp`, model, model==='CF-060'?537:614,model==='CF-060'?388:444)}</a><figcaption><bdi>${model}</bdi></figcaption></figure>`).join('');
    const body = `<main class="orchid-guide"><section class="page-hero"><div class="container orchid-width"><a href="${l.prefix}/insights/">${escape(c.insights)}</a><p class="section-label">${escape(c.category)}</p><h1>${escape(c.title)}</h1><p class="lead">${escape(c.description)}</p><p><time datetime="2026-12-08">2026-12-08</time> · MCCS Growing Media</p></div></section><section class="section"><div class="container orchid-width"><article class="article-body">${figure(0,1400,875,true)}<nav class="orchid-toc" aria-label="${escape(c.insights)}"><a href="#models">${escape(c.models)}</a><a href="#planting">${escape(c.planting)}</a><a href="#record">${escape(c.recordTitle)}</a><a href="#trial">${escape(c.trial)}</a></nav><p>${escape(c.intro)}</p><h2 id="models">${escape(c.models)}</h2><p>${escape(c.fit)}</p><div class="orchid-models">${modelFigures}</div><div class="orchid-table"><table><caption>${escape(c.dimensions[0])}</caption><thead><tr>${c.dimensions.slice(1).map(h=>`<th scope="col">${escape(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><h2>${escape(c.blendTitle)}</h2><p>${escape(c.blend)}</p><h2 id="planting">${escape(c.planting)}</h2><ol>${c.steps.map(s=>`<li>${escape(s)}</li>`).join('')}</ol><h2 id="record">${escape(c.recordTitle)}</h2><p>${escape(c.record)}</p><div class="orchid-record">${figure(1,822,1400)}${figure(2,1400,565)}</div><p>${escape(c.limits)}</p><h2 id="trial">${escape(c.trial)}</h2><p>${escape(c.trialIntro)}</p><ul>${c.checks.map(s=>`<li>${escape(s)}</li>`).join('')}</ul><h2>${escape(c.faq)}</h2>${c.questions.map(([q,a])=>`<h3>${escape(q)}</h3><p>${escape(a)}</p>`).join('')}<section class="orchid-next"><h2>${escape(c.ctaTitle)}</h2><p>${escape(c.cta)}</p><div class="hero-actions"><a class="btn btn-primary" href="${l.prefix}/contact/#quoteForm">${escape(c.sample)}</a><a href="${l.prefix}/products/">${escape(c.compare)}</a><a href="${l.prefix}/sample-shipping/">${escape(c.shipping)}</a></div></section></article></div></section></main>`;
    const schema = {'@context':'https://schema.org','@type':'Article',headline:c.title,description:c.description,inLanguage:l.lang,mainEntityOfPage:origin+route(l),datePublished:'2026-12-08',dateModified:'2026-12-08',image:figures.map(s=>origin+'/'+s),author:{'@type':'Organization',name:'MCCS Growing Media'},publisher:{'@type':'Organization',name:'MCCS Growing Media',url:origin}};
    html = `<!DOCTYPE html><html lang="${l.lang}" dir="${l.lang==='ar'?'rtl':'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(c.title)} | MCCS</title><meta name="description" content="${escape(c.description)}"><link rel="canonical" href="${origin}${route(l)}">${alternates}<meta property="og:type" content="article"><meta property="og:title" content="${escape(c.title)}"><meta property="og:description" content="${escape(c.description)}"><meta property="og:url" content="${origin}${route(l)}"><meta property="og:image" content="${origin}/${figures[0]}"><meta property="og:image:alt" content="${escape(c.captions[0])}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/assets/favicon.svg"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/assets/orchid-guide.css">${tracking}<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script></head><body>${header}${body}${footer}<script src="/assets/mobile-ux.js" defer></script><script src="/assets/ai-referral-tracking.js" defer></script></body></html>\n`;
  } else {
    html = fs.readFileSync(target,'utf8');
    html = html.replace(/<script id="mccs-consent-default">[\s\S]*?gtag\('config','G-[A-Z0-9]+'\);<\/script>/,tracking);
    html = html.replace(/<link\b(?=[^>]*hreflang=)[^>]*>/g,'').replace('</head>',alternates+'</head>');
    html = html.replace(/<div[^>]*class="language-switcher"[^>]*>[\s\S]*?<\/div>/, switcher(l.lang));
    if (!html.includes('name="twitter:card"')) html = html.replace('</head>','<meta name="twitter:card" content="summary_large_image"></head>');
    html = html.replace(/<img\b[^>]*loading="eager"[^>]*>/g, tag => tag.includes('fetchpriority=') ? tag : tag.replace('<img ', '<img fetchpriority="high" '));
  }
  html = html.replace(/(<script[^>]*type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/g, (all,start,value,end) => {
    const schema = JSON.parse(value);
    if (schema['@type'] !== 'Article') return all;
    schema.publisher = operator;
    schema.author = {'@id':operator['@id']};
    return start + JSON.stringify(schema).replaceAll('<','\\u003c') + end;
  });
  const title = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1];
  const labels = l.lang==='en'?['Model details and samples','View CF-060','View CF-060B']:l.lang==='zh-CN'?['查看型号并申请样品','查看 CF-060','查看 CF-060B']:[copy[l.lang].related,'CF-060','CF-060B'];
  const block = `<!-- orchid-model-links:start --><section class="orchid-next"><h2>${labels[0]}</h2><p><a href="${l.prefix}/products/cf-060/">${labels[1]}</a> · <a href="${l.prefix}/products/cf-060b/">${labels[2]}</a></p></section><!-- orchid-model-links:end -->`;
  html = html.replace(/<!-- orchid-model-links:start -->[\s\S]*?<!-- orchid-model-links:end -->/,'').replace('</article>',block+'</article>');
  fs.mkdirSync(path.dirname(target),{recursive:true}); fs.writeFileSync(target,html);
  for (const model of ['cf-060','cf-060b']) {
    const modelFile = `.${l.prefix}/products/${model}/index.html`;
    let page = fs.readFileSync(modelFile,'utf8');
    const entry = `<!-- orchid-guide:start --><section class="section"><div class="container"><h2><a href="${route(l)}">${title}</a></h2></div></section><!-- orchid-guide:end -->`;
    page = page.replace(/<!-- orchid-guide:start -->[\s\S]*?<!-- orchid-guide:end -->/,'').replace('</main>',entry+'</main>');
    fs.writeFileSync(modelFile,page);
  }
  for (const section of ['insights','products']) {
    const index = `.${l.prefix}/${section}/index.html`;
    let source = fs.readFileSync(index,'utf8');
    source = source.replace(/<!-- orchid-guide:start -->[\s\S]*?<!-- orchid-guide:end -->/,'');
    // Replace only the old handoff's unmarked article entry, not other sections.
    source = source.replace(/<section class="section"><div class="container"><h2><a href="[^"]*\/insights\/phalaenopsis-propagation-plugs\/">[\s\S]*?<\/section>/g,'');
    const entry = `<!-- orchid-guide:start --><section class="section"><div class="container"><h2><a href="${route(l)}">${title}</a></h2><a href="${route(l)}">${image('assets/application-records/web/orchid-nursery-batch.jpg',title,1400,875).replace('<img ', '<img style="display:block;width:100%;max-width:480px;height:auto" ')}</a></div></section><!-- orchid-guide:end -->`;
    source = source.replace('</main>',entry+'</main>'); fs.writeFileSync(index,source);
  }
}
const manifest = JSON.parse(fs.readFileSync('assets/language-routes.json','utf8'));
const options = locales.map(l => ({locale:l.lang==='zh-CN'?'cn':l.lang,label:l.label,href:route(l)}));
for (const l of locales) manifest[route(l)] = options;
fs.writeFileSync('assets/language-routes.json',JSON.stringify(manifest,null,2)+'\n');
console.log('Synchronized Phalaenopsis guide and catalog entries in EN/CN/ES/AR.');
