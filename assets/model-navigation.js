(() => {
  const chinese = document.documentElement.lang.toLowerCase().startsWith('zh');
  const locale = chinese ? 'cn' : document.documentElement.lang.toLowerCase().split('-')[0];
  const prefix = locale === 'en' ? '' : '/' + locale;
  // Keep model-specific and document requests independent of campaign links.
  const params = new URLSearchParams(location.search);
  const fragment = new URLSearchParams(location.hash.slice(1));
  const project = fragment.get('project');
  const contact = document.getElementById('quoteForm');
  if (contact && project && !params.has('model') && !params.has('document') &&
      !fragment.has('model')) {
    const application = contact.querySelector('[name="application"]');
    const message = contact.querySelector('[name="message"]');
    const briefs = {
      en: {
        oem: ['Private label retail pack', 'CF model or tray size, units per pack, pack count, label language and destination'],
        hydroponics: ['Hydroponic growing', 'Crop, holder opening and depth, water source, sample quantity, destination city and country']
      },
      es: {
        oem: ['Empaque retail de marca privada', 'Modelo CF o medidas de la charola, unidades por paquete, número de paquetes, idioma y destino']
      }
    };
    const brief = briefs[locale]?.[project];
    if (Array.isArray(brief) && application?.selectedIndex === 0 && message && !message.value &&
        Array.from(application.options).some(option => option.value === brief[0])) {
      application.value = brief[0];
      message.placeholder = brief[1];
      contact.scrollIntoView({block: 'start'});
    }
  }
  Promise.all(['/assets/model-pages.json','/assets/model-card-locales.json'].map(url=>fetch(url).then(response=>{
    if (!response.ok) throw new Error('Model information unavailable');
    return response.json();
  }))).then(([models,locales]) => {
    const allowed = new Set(models);
    const copy = locales[locale];
    const grid = document.getElementById('productMatrix');
    function linkCards() {
      if (!grid) return;
      grid.querySelectorAll('article[id]').forEach(card => {
        const model = card.id.toUpperCase();
        if (!allowed.has(model)) return;
        const heading = card.querySelector('h2');
        if (heading && !heading.querySelector('a')) {
          const link = document.createElement('a');
          link.href = prefix + '/products/' + card.id + '/';
          link.textContent = copy ? copy.models[model][0] : heading.textContent;
          heading.replaceChildren(link);
        }
        const inquiry = card.querySelector('a.btn-primary');
        if (inquiry) inquiry.href = prefix + '/contact/#model=' + encodeURIComponent(model);
        const image = card.querySelector('img');
        if (image && heading) {
          image.alt = model + ' ' + heading.textContent;
          if (!image.closest('a')) {
            const imageLink = document.createElement('a');
            imageLink.href = prefix + '/products/' + card.id + '/';
            imageLink.setAttribute('aria-label', model + ' ' + heading.textContent);
            image.replaceWith(imageLink);
            imageLink.appendChild(image);
          }
        }
        if (copy) {
          const description = card.querySelector('.matrix-body > p');
          if (description) description.textContent = copy.models[model][1];
          const values = card.querySelectorAll('dl dd');
          if (values[2]) values[2].textContent = model === 'CF-2735' ? copy.tray2735 : copy.tray;
          if (values[3]) values[3].textContent = copy.models[model][1];
        }
      });
    }
    if (grid) {
      linkCards();
      new MutationObserver(linkCards).observe(grid, {childList:true});
    }
    const form = document.getElementById('quoteForm');
    const queryModel = new URLSearchParams(location.search).get('model');
    const hashModel = new URLSearchParams(location.hash.slice(1)).get('model');
    const model = allowed.has(queryModel) ? queryModel : hashModel;
    if (!form || !allowed.has(model)) return;
    const quotation = new URLSearchParams(location.hash.slice(1)).get('purpose') === 'quote';
    const quoteMessages = {
      en: 'Please quote {model}.\nOrder quantity:\nBulk or retail packaging:\nDestination:\nPreferred trade terms:\nCrop and tray:',
      cn: '请提供 {model} 的报价。\n订购数量：\n散装或零售包装：\n目的地：\n预期贸易条款：\n作物与穴盘：',
      es: 'Solicito una oferta de {model}.\nCantidad:\nEmbalaje a granel o minorista:\nDestino:\nCondiciones comerciales:\nCultivo y bandeja:',
      ar: 'أطلب عرض سعر للطراز {model}.\nالكمية:\nالتعبئة بالجملة أو للتجزئة:\nالوجهة:\nالشروط التجارية المفضلة:\nالمحصول والصينية:'
    };
    document.querySelectorAll('.language-switcher a[lang], .language-switcher select option').forEach(option => {
      const value = option.tagName === 'A' ? option.getAttribute('href') : option.value;
      const destination = new URL(value, location.origin);
      if (destination.origin !== location.origin || !/\/contact\/$/.test(destination.pathname)) return;
      destination.hash = 'model=' + encodeURIComponent(model);
      if (quotation) destination.hash += '&purpose=quote';
      const route = destination.pathname + destination.search + destination.hash;
      if (option.tagName === 'A') option.setAttribute('href', route);
      else option.value = route;
    });
    const field = document.createElement('input');
    field.type = 'hidden'; field.name = 'requested_model'; field.value = model;
    form.appendChild(field);
    if (quotation) {
      const purpose = document.createElement('input');
      purpose.type = 'hidden'; purpose.name = 'request_type'; purpose.value = 'quotation';
      form.appendChild(purpose);
      const subject = form.querySelector('[name="_subject"]');
      if (subject) subject.value = 'MCCS Quotation Request: ' + model;
      const submit = form.querySelector('button[type="submit"]');
      if (submit) {
        const labels = {en:'Request Quote', cn:'提交报价请求', es:'Solicitar cotización', ar:'طلب عرض سعر'};
        submit.setAttribute('data-quote-label', labels[locale] || labels.en);
        if (submit.getAttribute('aria-busy') !== 'true') submit.textContent = labels[locale] || labels.en;
      }
    }
    const context = document.createElement('p');
    context.className = 'model-request-context';
    context.textContent = copy ? copy.requested : chinese ? '咨询型号：' : 'Requested model: ';
    const modelLink = document.createElement('a');
    modelLink.href = prefix + '/products/' + model.toLowerCase() + '/';
    modelLink.textContent = model;
    context.appendChild(modelLink);
    form.prepend(context);
    const message = form.querySelector('[name="message"]');
    if (message && !message.value) message.value = quotation
      ? (quoteMessages[locale] || quoteMessages.en).replace('{model}',model)
      : copy ? copy.inquiry.replace('{model}',model) : chinese
      ? '我想了解 ' + model + ' 的样品与适配。作物：\n穴盘或支撑件：\n目的地：\n预计数量：'
      : 'Please help me evaluate ' + model + '.\nCrop:\nTray or holder:\nDestination:\nExpected quantity:';
  }).catch(() => {});
})();
