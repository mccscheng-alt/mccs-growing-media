import fs from 'node:fs';
import path from 'node:path';

const origin = 'https://www.mccsgrowingmedia.com';
const models = ['CF-128', 'CF-072', 'CF-2735', 'CF-5050', 'CF-167', 'CF-200', 'CF-006', 'CF-005', 'CF-3038', 'CF-128B', 'CF-060B', 'CF-060', 'CF-3038B', 'CF-3545'];
const products = JSON.parse(fs.readFileSync('data/products.json', 'utf8'));
const cn = JSON.parse(fs.readFileSync('assets/products-cn.js', 'utf8').match(/const productCn = (\{[\s\S]*?\n\});/)[1]);
const translations = JSON.parse(fs.readFileSync('data/model-page-locales.json', 'utf8'));
const selected = models.map(model => {
  const product = products.find(item => item.model === model);
  if (!product) throw new Error('Missing model ' + model);
  return product;
});
const escape = value => String(value || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const routes = {};
const pairOf = model => ({'CF-128':'CF-128B', 'CF-128B':'CF-128', 'CF-3038':'CF-3038B', 'CF-3038B':'CF-3038'}[model]);
const note = (model, chinese) => {
  if (['CF-128', 'CF-128B'].includes(model)) return chinese
    ? 'CF-128 用于组培苗驯化与移栽，CF-128B 用于扦插繁殖。两者登记尺寸相同，但面向不同繁殖流程。开口、开缝及穴盘操作适配性应以样品确认。'
    : 'CF-128 is positioned for tissue-culture acclimatization and transplanting; CF-128B is positioned for cuttings propagation. They share the same listed dimensions but serve different propagation workflows. Opening, split and tray handling should be confirmed by sample.';
  if (['CF-3038', 'CF-3038B'].includes(model)) return chinese
    ? 'CF-3038 面向扦插繁殖，CF-3038B 面向水培和受控环境种植流程。两者登记尺寸相同，支撑件及穴盘适配性必须通过样品确认，不能仅凭尺寸认定可互换。'
    : 'CF-3038 is positioned for cuttings propagation, while CF-3038B is positioned for hydroponic and controlled-environment workflows. They share the same listed dimensions. Holder and tray fit must be confirmed by sample; matching dimensions alone do not establish interchangeability.';
  return chinese
    ? '参考穴盘不代表保证适配，也不表示包含穴盘。请提供穴孔图纸，并通过样品确认开口形式、操作方式与移栽表现。'
    : 'A tray reference does not guarantee compatibility or include the tray. Provide a cavity drawing and confirm opening details, handling and transplant performance with samples.';
};
function block(file, key, content, anchor = '</main>') {
  let html = fs.readFileSync(file, 'utf8');
  const start = '<!-- ' + key + ' START -->', end = '<!-- ' + key + ' END -->';
  const value = start + content + end;
  const expression = new RegExp(start + '[\\s\\S]*?' + end);
  html = expression.test(html) ? html.replace(expression, value) : html.replace(anchor, value + anchor);
  if (!html.includes('href="/assets/model-pages.css"')) html = html.replace('</head>', '<link rel="stylesheet" href="/assets/model-pages.css"></head>');
  fs.writeFileSync(file, html);
}
for (const chinese of [false, true]) {
  const prefix = chinese ? '/cn' : '';
  const catalog = fs.readFileSync('.' + prefix + '/products/index.html', 'utf8');
  const originalHead = catalog.match(/<head[^>]*>([\s\S]*?)<\/head>/i)[1];
  const originalHeader = catalog.match(/<header\b[\s\S]*?<\/header>/i)[0];
  const footer = catalog.match(/<footer\b[\s\S]*?<\/footer>/i)[0];
  const pick = (en, zh) => chinese ? zh : en;
  for (const p of selected) {
    const urlPath = prefix + '/products/' + p.slug + '/';
    const englishPath = '/products/' + p.slug + '/';
    const chinesePath = '/cn/products/' + p.slug + '/';
    const title = p.model + ' ' + (chinese ? cn[p.model][0] : p.name_en) + ' | MCCS';
    const description = chinese ? cn[p.model][1] : p.description;
    const inquiry = prefix + '/contact/#model=' + encodeURIComponent(p.model);
    let head = originalHead.replace(/<!-- GENERATED PRODUCT ITEMLIST START -->[\s\S]*?<!-- GENERATED PRODUCT ITEMLIST END -->/g, '')
      .replace(/<link[^>]*href="\/assets\/model-pages.css"[^>]*>/g, '')
      .replace(/<script[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/g, '')
      .replace(/<link\b(?=[^>]*rel=["'](?:canonical|alternate)["'])[^>]*>/g, '')
      .replace(/<meta\b(?=[^>]*(?:name=["']description["']|property=["']og:[^"']+["']|name=["']twitter:[^"']+["']))[^>]*>/g, '')
      .replace(/<title>[\s\S]*?<\/title>/, '<title>' + escape(title) + '</title>');
    const image = origin + '/' + p.image;
    const schema = [
      {'@context':'https://schema.org', '@type':'Product', '@id':origin + urlPath + '#product', name:title.replace(' | MCCS',''), sku:p.model, model:p.model, brand:{'@type':'Brand',name:'MCCS'}, image:[image], description, url:origin+urlPath, additionalProperty:[{'@type':'PropertyValue', name:pick('Listed dimensions','登记尺寸'), value:p.size},{'@type':'PropertyValue',name:pick('Application','应用'),value:chinese?cn[p.model][1]:p.bestFor},{'@type':'PropertyValue',name:pick('Tray fit','穴盘适配'),value:chinese?'穴盘或支撑件适配性以样品确认。':p.trayFit}]},
      {'@context':'https://schema.org', '@type':'BreadcrumbList', itemListElement:[{'@type':'ListItem',position:1,name:pick('Products','产品目录'),item:origin+prefix+'/products/'},{'@type':'ListItem',position:2,name:p.model,item:origin+urlPath}]}
    ];
    head += '<meta name="description" content="' + escape(description) + '"><link rel="canonical" href="' + origin+urlPath + '"><link rel="alternate" hreflang="en" href="' + origin+englishPath + '"><link rel="alternate" hreflang="zh-CN" href="' + origin+chinesePath + '"><link rel="alternate" hreflang="x-default" href="' + origin+englishPath + '"><meta property="og:type" content="product"><meta property="og:title" content="' + escape(title) + '"><meta property="og:description" content="' + escape(description) + '"><meta property="og:url" content="' + origin+urlPath + '"><meta property="og:image" content="' + image + '"><meta name="twitter:card" content="summary_large_image"><link rel="stylesheet" href="/assets/model-pages.css">' + schema.map(item=>'<script type="application/ld+json">'+JSON.stringify(item).replaceAll('<','\\u003c')+'</script>').join('');
    const header = originalHeader.replace(/<div[^>]*class="language-switcher"[^>]*>[\s\S]*?<\/div>/, '<div class="language-switcher" aria-label="Language"><a href="'+englishPath+'" lang="en">EN</a><a href="'+chinesePath+'" lang="zh-CN">中文</a></div>');
    const counterpart = selected.find(item=>item.model === pairOf(p.model));
    const related = counterpart || selected.find(item=>item.model!==p.model && item.applicationTags.some(tag=>p.applicationTags.includes(tag)));
    const dims = p.model === 'CF-2735'
      ? pick('Hydrated dimensions: top diameter 27 mm / bottom diameter 23 mm / height 35 mm. Supplied dry.','吸水后尺寸：上口直径 27 mm / 下口直径 23 mm / 高度 35 mm。干态供货。')
      : pick('Listed catalog dimensions. Confirm the measurement condition, tolerances and hydrated fit in the written sample specification.','以上为登记目录尺寸。测量状态、公差与吸水后适配性以书面样品规格确认。');
    const body = '<main class="model-detail"><section class="section"><div class="container"><nav class="model-breadcrumb" aria-label="Breadcrumb"><a href="'+prefix+'/products/">'+pick('Products','产品目录')+'</a> / '+p.model+'</nav><div class="model-layout"><figure><img src="/'+p.image+'" width="537" height="388" loading="eager" fetchpriority="high" decoding="async" alt="'+escape(p.model+' '+(chinese?cn[p.model][0]:p.name_en))+'"><figcaption>'+pick('Product photograph. Confirm the current sample before ordering.','产品实拍参考，订购前请确认当前样品。')+'</figcaption></figure><div><h1>'+escape(p.model+' '+(chinese?cn[p.model][0]:p.name_en))+'</h1><p class="lead">'+escape(description)+'</p><dl class="model-specs"><dt>'+pick('Dimensions','尺寸')+'</dt><dd>'+escape(p.size)+'</dd><dt>'+pick('Application','应用')+'</dt><dd>'+escape(chinese?cn[p.model][1]:p.bestFor)+'</dd><dt>'+pick('Tray / holder','穴盘与支撑件')+'</dt><dd>'+escape(chinese?(p.model==='CF-2735'?'参考 180 孔穴盘，需样品确认。':'穴盘或支撑件适配性请提供图纸并以样品确认。'):p.trayFit)+'</dd></dl><p>'+dims+'</p><div class="cta-actions"><a class="btn btn-primary" href="'+inquiry+'">'+pick('Request Sample','申请样品')+'</a><a class="btn btn-secondary" href="https://wa.me/8618922290417?text='+encodeURIComponent('Please help me evaluate MCCS '+p.model+' samples.')+'">WhatsApp</a></div></div></div></div></section><section class="section model-notes"><div class="container"><h2>'+pick('Choose by workflow, then confirm fit','先确认流程，再确认适配')+'</h2><p>'+note(p.model,chinese)+'</p>'+(related?'<p><a href="'+prefix+'/products/'+related.slug+'/">'+pick('Compare with ','对比型号 ')+related.model+'</a></p>':'')+'<h2>'+pick('Before a sample trial','样品测试前请准备')+'</h2><ul><li>'+pick('Crop and propagation stage; tray or holder cavity drawing.','作物与繁殖阶段，以及穴盘或支撑件穴孔图纸。')+'</li><li>'+pick('Hydrated dimensions, irrigation conditions and intended handling method.','吸水后尺寸、灌溉条件与计划操作方式。')+'</li><li>'+pick('Destination, trial quantity and packaging needs for a written quotation.','目的地、试用数量与包装需求，用于确认书面报价。')+'</li></ul><p>'+pick('Opening details, formulation, tolerances and performance must be agreed for the current sample. No universal rooting-time or survival-rate guarantee is stated.','开口形式、配方、公差与表现以当前样品及约定为准，不承诺统一生根天数或成活率。')+'</p><a class="btn btn-primary" href="'+inquiry+'">'+pick('Contact Sales about '+p.model,'咨询 '+p.model)+'</a></div></section></main>';
    const html = '<!DOCTYPE html><html lang="'+(chinese?'zh-CN':'en')+'"><head>'+head+'</head><body class="'+(chinese?'cn-site ':'')+'page-model">'+header+body+footer+'<script src="/assets/mobile-ux.js" defer></script><script src="/assets/ai-referral-tracking.js" defer></script></body></html>\n';
    const file = '.'+urlPath+'index.html';
    fs.mkdirSync(path.dirname(file),{recursive:true}); fs.writeFileSync(file,html);
    routes[urlPath] = [{locale:'en',label:'EN',href:englishPath},{locale:'cn',label:'中文',href:chinesePath}];
  }
  const links = selected.map(p=>'<li><a href="'+prefix+'/products/'+p.slug+'/">'+p.model+' '+escape(chinese?cn[p.model][0]:p.name_en)+'</a></li>').join('');
  const comparison = '<section class="section"><div class="container"><h2>'+pick('Selected model details','常用型号详情')+'</h2><ul class="model-directory">'+links+'</ul><h2>'+pick('Same dimensions, different workflows','相同尺寸，不同应用流程')+'</h2><p>'+note('CF-128',chinese)+'</p><p>'+note('CF-3038',chinese)+'</p></div></section>';
  block('.'+prefix+'/products/index.html','MODEL DETAILS',comparison);
  const appFiles = ['applications/tissue-culture-acclimatization-plugs/index.html','applications/72-cell-cutting-propagation-plugs/index.html','applications/hydroponic-lettuce-grow-plugs/index.html'];
  for (const app of appFiles) {
    const file = '.'+prefix+'/'+app;
    if (fs.existsSync(file)) block(file,'MODEL WORKFLOW COMPARISON',comparison);
  }
}
const manifest = JSON.parse(fs.readFileSync('assets/language-routes.json','utf8'));
const localeOptions = [
  {locale:'en',label:'EN',prefix:'',lang:'en'},
  {locale:'cn',label:'中文',prefix:'/cn',lang:'zh-CN'},
  {locale:'es',label:'ES',prefix:'/es',lang:'es'},
  {locale:'ar',label:'AR',prefix:'/ar',lang:'ar'}
];
function translateFragment(fragment, locale) {
  const copy = translations[locale];
  const replacements = [...Object.entries(copy.text)];
  for (const p of selected) {
    replacements.push([p.name_en, copy.models[p.model][0]]);
    replacements.push([p.description, copy.models[p.model][1]]);
    replacements.push([p.bestFor, copy.models[p.model][1]]);
    replacements.push([p.trayFit, p.model === 'CF-2735' ? copy.tray2735 : copy.tray]);
  }
  replacements.sort((a,b)=>b[0].length-a[0].length);
  for (const [from,to] of replacements) fragment = fragment.replaceAll(from,to);
  return fragment.replaceAll('Top Ø',locale==='es'?'Diámetro superior':'القطر العلوي')
    .replaceAll('Bottom Ø',locale==='es'?'Diámetro inferior':'القطر السفلي')
    .replaceAll('Height ',locale==='es'?'Altura ':'الارتفاع ');
}
for (const locale of ['es','ar']) {
  const source = fs.readFileSync(locale+'/products/index.html','utf8');
  const sharedLabels = locale === 'es'
    ? {'Factory-Direct Growing Media':'Sustratos para compradores B2B','CF Series Catalog':'Catálogo de la serie CF','Compare Models':'Comparar modelos','Privacy Policy':'Política de privacidad'}
    : {'Factory-Direct Growing Media':'أوساط زراعية للمشترين التجاريين','CF Series Catalog':'كتالوج سلسلة CF','Compare Models':'مقارنة الموديلات','Privacy Policy':'سياسة الخصوصية','Guangzhou, Guangdong, China':'غوانغتشو، غوانغدونغ، الصين'};
  const localizeShared = text => Object.entries(sharedLabels).reduce((value,[from,to])=>value.replaceAll(from,to),text);
  const header = localizeShared(source.match(/<header\b[\s\S]*?<\/header>/i)[0]);
  const footer = localizeShared(source.match(/<footer\b[\s\S]*?<\/footer>/i)[0]).replaceAll('+86 189 2229 0417','<bdi dir="ltr">+86 189 2229 0417</bdi>');
  for (const p of selected) {
    let html = fs.readFileSync('products/'+p.slug+'/index.html','utf8');
    html = html.replace(/<header\b[\s\S]*?<\/header>/i,'').replace(/<footer\b[\s\S]*?<\/footer>/i,'');
    html = translateFragment(html,locale)
      .replace('<html lang="en">','<html lang="'+locale+'"'+(locale==='ar'?' dir="rtl"':'')+'>')
      .replaceAll('https://www.mccsgrowingmedia.com/products/'+p.slug+'/','https://www.mccsgrowingmedia.com/'+locale+'/products/'+p.slug+'/')
      .replaceAll('href="/products/','href="/'+locale+'/products/')
      .replaceAll('href="/contact/','href="/'+locale+'/contact/')
      .replaceAll('https://www.mccsgrowingmedia.com/products/','https://www.mccsgrowingmedia.com/'+locale+'/products/');
    html = html.replace('<body class="page-model">','<body class="page-model">'+header)
      .replace('</main>','</main>'+footer);
    fs.mkdirSync(locale+'/products/'+p.slug,{recursive:true});
    fs.writeFileSync(locale+'/products/'+p.slug+'/index.html',html);
  }
  const englishCatalog = fs.readFileSync('products/index.html','utf8');
  const comparison = englishCatalog.match(/<!-- MODEL DETAILS START -->([\s\S]*?)<!-- MODEL DETAILS END -->/)[1];
  block(locale+'/products/index.html','MODEL DETAILS',translateFragment(comparison,locale).replaceAll('href="/products/','href="/'+locale+'/products/'));
}
for (const p of selected) {
  const options = localeOptions.map(({locale,label,prefix})=>({locale,label,href:prefix+'/products/'+p.slug+'/'}));
  for (const option of localeOptions) {
    const route = option.prefix+'/products/'+p.slug+'/';
    routes[route] = options;
    const file = '.'+route+'index.html';
    let html = fs.readFileSync(file,'utf8').replace(/<link\b(?=[^>]*rel=["']alternate["'])[^>]*>/g,'');
    const alternates = localeOptions.map(o=>'<link rel="alternate" hreflang="'+o.lang+'" href="'+origin+o.prefix+'/products/'+p.slug+'/">').join('')+'<link rel="alternate" hreflang="x-default" href="'+origin+'/products/'+p.slug+'/">';
    html = html.replace('</head>',alternates+'</head>');
    html = html.replace(/<div[^>]*class="language-switcher"[^>]*>[\s\S]*?<\/div>/,'<div class="language-switcher" aria-label="Language">'+localeOptions.map(o=>'<a href="'+o.prefix+'/products/'+p.slug+'/" lang="'+o.lang+'">'+o.label+'</a>').join('')+'</div>');
    fs.writeFileSync(file,html);
  }
}
Object.assign(manifest,routes);
fs.writeFileSync('assets/language-routes.json',JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync('assets/model-pages.json',JSON.stringify(models)+'\n');
fs.writeFileSync('assets/model-card-locales.json',JSON.stringify(Object.fromEntries(Object.entries(translations).map(([lang,copy])=>[lang,{models:copy.models,requested:copy.requested,inquiry:copy.inquiry,tray:copy.tray,tray2735:copy.tray2735}])),null,2)+'\n');
for (const prefix of ['', '/cn', '/es', '/ar']) {
  for (const page of ['products','contact']) {
    const file = '.'+prefix+'/'+page+'/index.html';
    let html = fs.readFileSync(file,'utf8');
    if (!html.includes('/assets/model-navigation.js')) html = html.replace('</body>','<script src="/assets/model-navigation.js" defer></script></body>');
    fs.writeFileSync(file,html);
  }
}
console.log('Generated 56 model pages in EN/CN/ES/AR; no public prices or offers added.');
