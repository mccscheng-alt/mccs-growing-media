import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const content = JSON.parse(fs.readFileSync(path.join(root, 'data/carnation-guide.json'), 'utf8'));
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
const photo = (l, eager = false) => `<img src="${content.image}" width="${content.width}" height="${content.height}" alt="${escape(l.alt)}" loading="${eager ? 'eager' : 'lazy'}"${eager ? ' fetchpriority="high"' : ''} decoding="async">`;
const marker = /<!-- carnation-guide:start -->[\s\S]*?<!-- carnation-guide:end -->/g;

for (const l of content.locales) {
  const template = fs.readFileSync(file(`${l.prefix}/insights/cutting-propagation-root-observations/`), 'utf8');
  const switches = content.locales.map(x => `<a href="${route(x)}" lang="${x.lang}"${x.lang === l.lang ? ' aria-current="page"' : ''}>${x.label}</a>`).join('');
  const header = requireMatch(template, /<header class="site-header">[\s\S]*?<\/header>/, 'localized header')
    .replace(/<div[^>]*class="language-switcher"[^>]*>[\s\S]*?<\/div>/, `<div class="language-switcher" aria-label="Language">${switches}</div>`);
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
    inLanguage:l.lang, datePublished:content.date, dateModified:content.updated,
    mainEntityOfPage:url, image:[site + content.image], citation:content.source,
    author:{'@id':operator['@id']}, publisher:{'@id':operator['@id']}
  }, {
    '@type':'BreadcrumbList', itemListElement:[
      {'@type':'ListItem', position:1, name:l.insights, item:site + l.prefix + '/insights/'},
      {'@type':'ListItem', position:2, name:l.title, item:url}
    ]
  }, {
    '@type':'FAQPage', mainEntity:l.faqs.map(([name,text]) => ({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}}))
  }];
  const html = `<!DOCTYPE html><html lang="${l.lang}" dir="${l.dir}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(l.title)} | MCCS</title><meta name="description" content="${escape(l.description)}">
<link rel="canonical" href="${url}">${alternates}
<meta property="og:type" content="article"><meta property="og:title" content="${escape(l.title)}"><meta property="og:description" content="${escape(l.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${site}${content.image}"><meta property="og:image:width" content="${content.width}"><meta property="og:image:height" content="${content.height}"><meta property="og:image:alt" content="${escape(l.alt)}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/assets/yunnan-rooting.css"><link rel="stylesheet" href="/assets/carnation-guide.css">
${tracking}<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')}</script>
</head><body class="yunnan-article carnation-guide">${header}<main><article class="container yunnan-story">
<header class="yunnan-heading"><a href="${l.prefix}/insights/">${escape(l.insights)}</a><p class="section-label">${escape(l.category)}</p><h1>${escape(l.title)}</h1><p>MCCS Growing Media · <time datetime="${content.date}">${content.date}</time></p><p class="lead">${escape(l.lead)}</p></header>
<figure class="carnation-photo"><a href="${content.image}">${photo(l,true)}</a><figcaption>${escape(l.caption)} <a href="${content.image}">${escape(l.view)}</a></figcaption></figure>
<section><h2>${escape(l.sourceLabel)}</h2><p>${escape(l.sourceText)}</p><p><a href="${content.source}" target="_blank" rel="noopener">Eco Plug</a></p></section>
<section><h2>${escape(l.observedTitle)}</h2><ul>${l.observed.map(s=>`<li>${escape(s)}</li>`).join('')}</ul><h2>${escape(l.limitsTitle)}</h2><p>${escape(l.limits)}</p></section>
<section><h2>${escape(l.trialTitle)}</h2><p>${escape(l.trialIntro)}</p><ul>${l.checks.map(s=>`<li>${escape(s)}</li>`).join('')}</ul><h3>${escape(l.metric)}</h3><p>${escape(l.result)}</p></section>
<section><h2>${escape(l.modelsTitle)}</h2><p>${escape(l.modelsText)}</p><p><a href="${l.prefix}/products/cf-128b/">CF-128B</a> · <a href="${l.prefix}/products/cf-3038/">CF-3038</a></p><p><a href="${l.prefix}/insights/cutting-propagation-root-observations/">${escape(l.related)}</a></p></section>
<section><h2>${escape(l.faqTitle)}</h2>${l.faqs.map(([q,a])=>`<details><summary>${escape(q)}</summary><p>${escape(a)}</p></details>`).join('')}</section>
<section class="yunnan-cta"><h2>${escape(l.ctaTitle)}</h2><p>${escape(l.ctaText)}</p><div class="hero-actions"><a class="btn btn-primary" href="${l.prefix}/contact/#quoteForm">${escape(l.sample)}</a><a class="btn btn-outline" href="${l.prefix}/products/">${escape(l.compare)}</a><a href="${l.prefix}/sample-shipping/">${escape(l.shipping)}</a></div></section>
</article></main>${tail}</body></html>\n`;
  fs.mkdirSync(path.dirname(file(route(l))), {recursive:true});
  fs.writeFileSync(file(route(l)),html);
  const entry = `<!-- carnation-guide:start --><section class="section"><div class="container carnation-entry"><div><p class="section-label">${escape(l.category)}</p><h2><a href="${route(l)}">${escape(l.title)}</a></h2><p>${escape(l.lead)}</p><a href="${route(l)}">${escape(l.open)}</a></div><a class="carnation-entry-photo" href="${route(l)}">${photo(l)}</a></div></section><!-- carnation-guide:end -->`;
  let index = fs.readFileSync(file(`${l.prefix}/insights/`),'utf8');
  if (!index.includes('/assets/carnation-guide.css')) index = index.replace('</head>','<link rel="stylesheet" href="/assets/carnation-guide.css"></head>');
  index = index.match(marker) ? index.replace(marker,entry) : index.replace('</main>',entry + '</main>');
  fs.writeFileSync(file(`${l.prefix}/insights/`),index);
}
const manifestFile = path.join(root,'assets/language-routes.json');
const manifest = JSON.parse(fs.readFileSync(manifestFile,'utf8'));
const options = content.locales.map(l => ({locale:l.lang==='zh-CN'?'cn':l.lang,label:l.label,href:route(l)}));
for (const l of content.locales) manifest[route(l)] = options;
fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
console.log('Synchronized four-language carnation photo record, Insights entries and language routes.');
