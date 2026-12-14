import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const content = JSON.parse(fs.readFileSync(path.join(root, 'data/cutting-day-14.json'), 'utf8'));
const site = 'https://www.mccsgrowingmedia.com';
const route = l => `${l.prefix}/insights/${content.slug}/`;
const file = url => path.join(root, url.replace(/^\//, ''), 'index.html');
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const requireMatch = (text, expression, label) => {
  const match = text.match(expression);
  if (!match) throw new Error(`Missing ${label}`);
  return match[0];
};
const alternates = content.locales.map(l => `<link rel="alternate" hreflang="${l.lang}" href="${site}${route(l)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${site}${route(content.locales[0])}">`;
const photo = (l, i, eager = false) => `<img src="${content.images[i]}" width="1280" height="1706" alt="${escape(l.photos[i][2])}" loading="${eager ? 'eager' : 'lazy'}"${eager ? ' fetchpriority="high"' : ''} decoding="async">`;
const marker = /<!-- cutting-day-14:start -->[\s\S]*?<!-- cutting-day-14:end -->/g;

for (const l of content.locales) {
  const template = fs.readFileSync(file(`${l.prefix}/insights/cutting-propagation-root-observations/`), 'utf8');
  const switches = content.locales.map(x => `<a href="${route(x)}" lang="${x.lang}"${x.lang === l.lang ? ' aria-current="page"' : ''}>${x.label}</a>`).join('');
  const header = requireMatch(template, /<header class="site-header">[\s\S]*?<\/header>/, 'localized header')
    .replace(/<div[^>]*class="language-switcher"[^>]*>[\s\S]*?<\/div>/, `<div class="language-switcher" aria-label="${({en:'Language','zh-CN':'语言',es:'Idioma',ar:'اللغة'})[l.lang]}">${switches}</div>`);
  const tail = requireMatch(template, /<footer class="site-footer">[\s\S]*?(?=<\/body>)/, 'footer and consent controls');
  const tracking = [...template.split('</head>')[0].matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/g)].map(m => m[0]).filter(s => !s.includes('application/ld+json')).join('\n');
  const schemas = [...template.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m => {
    const schema = JSON.parse(m[1]);
    return schema['@graph'] || [schema];
  });
  const operator = schemas.find(s => s['@type'] === 'Organization');
  if (!operator) throw new Error('Missing approved site operator');
  const url = site + route(l);
  const graph = [operator, {
    '@type':'Article', '@id':url + '#article', headline:l.title, description:l.description,
    inLanguage:l.lang, datePublished:content.date, dateModified:content.date,
    mainEntityOfPage:url, image:content.images.map(image => site + image),
    author:{'@id':operator['@id']}, publisher:{'@id':operator['@id']}
  }, {
    '@type':'BreadcrumbList', itemListElement:[
      {'@type':'ListItem', position:1, name:l.insights, item:site + l.prefix + '/insights/'},
      {'@type':'ListItem', position:2, name:l.title, item:url}
    ]
  }];
  const figures = l.photos.map(([name, caption], i) => `<figure>
<a href="${content.images[i]}" data-pswp-width="1280" data-pswp-height="1706">${photo(l, i, true)}</a>
<figcaption><strong>${escape(name)}</strong> ${escape(caption)}</figcaption>
</figure>`).join('\n');
  const guide = '/insights/substrate-plug-ec-ph-testing-protocol/';
  const localGuide = fs.existsSync(file(l.prefix + guide));
  const separator = l.lang === 'zh-CN' ? '' : ' ';
  const period = l.lang === 'zh-CN' ? '。' : '.';
  const html = `<!DOCTYPE html><html lang="${l.lang}" dir="${l.dir}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(l.title)} | MCCS</title><meta name="description" content="${escape(l.description)}">
<link rel="canonical" href="${url}">${alternates}
<meta property="og:type" content="article"><meta property="og:title" content="${escape(l.title)}"><meta property="og:description" content="${escape(l.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${site}${content.images[0]}"><meta property="og:image:width" content="1280"><meta property="og:image:height" content="1706"><meta property="og:image:alt" content="${escape(l.photos[0][2])}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/assets/yunnan-rooting.css"><link rel="stylesheet" href="/assets/vendor/photoswipe/photoswipe.css">
<style>
.cutting-photos .yunnan-heading{margin-block:8px 20px}
.cutting-photos .yunnan-heading h1{margin:12px 0;text-wrap:balance}
.cutting-photos .yunnan-heading p:not(.section-label){margin-block:10px}
.cutting-photos .yunnan-heading .lead{line-height:1.55}
.cutting-photos .yunnan-gallery{margin-top:16px}
@media(max-width:680px){
  .cutting-photos .yunnan-heading h1{font-size:28px}
  .cutting-photos .yunnan-story section{margin-block:32px}
}
.cutting-photos .yunnan-story{max-width:900px}.cutting-photos .yunnan-gallery img{height:auto;max-height:none}.cutting-photos figcaption strong{display:block;color:#20302a}.cutting-photos .hero-actions{flex-wrap:wrap}</style>
${tracking}<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')}</script>
</head><body class="yunnan-article cutting-photos">${header}<main><article class="container yunnan-story">
<header class="yunnan-heading"><a href="${l.prefix}/insights/">${escape(l.insights)}</a><p class="section-label">${escape(l.category)}</p><h1>${escape(l.title)}</h1><p>MCCS Growing Media · <time datetime="${content.date}">${content.date}</time></p><p class="lead">${escape(l.lead)}</p></header>
<div class="yunnan-gallery">
${figures}
</div>
<section><h2>${escape(l.question)}</h2><p>${escape(l.note)}</p></section>
<section class="yunnan-cta"><h2>${escape(l.next)}</h2>
<p>${escape(l.text)}${separator}<a href="${localGuide ? l.prefix + guide : guide}"${localGuide ? '' : ' hreflang="en"'}>${escape(l.guide)}</a>${period}</p>
<div class="hero-actions"><a class="btn btn-primary" href="${l.prefix}/products/">${escape(l.compare)}</a><a class="btn btn-outline" href="${l.prefix}/contact/#quoteForm">${escape(l.spec)}</a></div></section>
</article></main>${tail}</body></html>\n`;
  fs.mkdirSync(path.dirname(file(route(l))), {recursive:true});
  fs.writeFileSync(file(route(l)),html);
  const entry = `<!-- cutting-day-14:start --><section class="section"><div class="container carnation-entry"><div><p class="section-label">${escape(l.category)}</p><h2><a href="${route(l)}">${escape(l.title)}</a></h2><p>${escape(l.lead)}</p><a href="${route(l)}">${escape(l.open)}</a></div><a class="carnation-entry-photo" href="${route(l)}">${photo(l,0)}</a></div></section><!-- cutting-day-14:end -->`;
  let index = fs.readFileSync(file(`${l.prefix}/insights/`),'utf8');
  if (!index.includes('/assets/carnation-guide.css')) index = index.replace('</head>','<link rel="stylesheet" href="/assets/carnation-guide.css"></head>');
  const anchor = '<!-- factory-demonstrations:end -->';
  if (index.match(marker)) index = index.replace(marker,entry);
  else if (index.includes(anchor)) index = index.replace(anchor,anchor + '\n' + entry);
  else if (index.includes('</main>')) index = index.replace('</main>',entry + '</main>');
  else throw new Error('Missing Insights main section for ' + l.lang);
  fs.writeFileSync(file(`${l.prefix}/insights/`),index);
}
const manifestFile = path.join(root,'assets/language-routes.json');
const manifest = JSON.parse(fs.readFileSync(manifestFile,'utf8'));
const options = content.locales.map(l => ({locale:l.lang==='zh-CN'?'cn':l.lang,label:l.label,href:route(l)}));
for (const l of content.locales) manifest[route(l)] = options;
fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
console.log('Synchronized four-language day 14 photo record, Insights entries and language routes.');
