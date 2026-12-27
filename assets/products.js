
const ui = {
 en:{category:'Category',size:'Size',tray:'Tray Fit',best:'Best For',carton:'Carton Qty',moq:'MOQ',quick:'Quick View',close:'Close Quick View',quote:'Request Quote & Sample',material:'Material',packaging:'Packaging',docs:'Document support',more:'More details'},
 es:{category:'Categoría',size:'Tamaño',tray:'Bandeja / Contenedor',best:'Uso recomendado',carton:'Cantidad por caja',moq:'MOQ',quick:'Vista rápida',close:'Cerrar vista',quote:'Solicitar muestra',material:'Material',packaging:'Empaque',docs:'Documentos',more:'Más detalles'},
 ar:{category:'الفئة',size:'المقاس',tray:'الدرج / الحاوية',best:'الاستخدام المناسب',carton:'كمية الكرتون',moq:'الحد الأدنى',quick:'عرض سريع',close:'إغلاق العرض',quote:'طلب عرض وعينة',material:'المادة',packaging:'التغليف',docs:'المستندات',more:'تفاصيل إضافية'}
};
const esTerms = {
 'Hydroponic Plug':'Plug para hidroponía', 'Seedling Plug':'Plug para plántulas',
 'Cuttings Propagation Plug':'Plug para esquejes', 'Orchid Plug':'Plug para orquídeas',
 'Orchid Planting Cup':'Maceta para orquídeas', 'Succulent Growing Cup':'Maceta para suculentas',
 'Tissue Culture Plug':'Plug para cultivo de tejidos', 'Cylindrical Plug':'Plug cilíndrico',
 'Staghorn Fern Mounting Ball':'Bola de montaje para helecho cuerno de alce',
 Hydroponic:'Hidroponía', Seedling:'Plántulas', Cuttings:'Esquejes', Orchid:'Orquídeas',
 'Tissue Culture':'Cultivo de tejidos', Succulent:'Suculentas', 'Staghorn Fern':'Helecho cuerno de alce', Epiphyte:'Epífitas'
};
async function loadProducts(){
 const grid=document.getElementById('productMatrix'); const compareBody=document.getElementById('productCompareBody'); if(!grid)return;
 const lang=grid.dataset.lang||document.documentElement.lang||'en'; const t=ui[lang]||ui.en;
 const term = value => lang==='es' && Object.hasOwn(esTerms,value) ? esTerms[value] : value;
 const normalize = value => lang==='es' ? value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'') : value.toLowerCase();
 const categoryFilter=document.getElementById('categoryFilter'); const productFilter=document.getElementById('productFilter'); const appButtons=[...document.querySelectorAll('.app-filter')]; let currentApp='';
 let products=[]; try{products=await (await fetch('/data/products.json',{cache:'no-store'})).json()}catch(e){grid.innerHTML='<p>Unable to load products.</p>';return;}
 [...new Set(products.map(p=>p.category).filter(Boolean))].forEach(cat=>{const opt=document.createElement('option');opt.value=cat;opt.textContent=term(cat);categoryFilter?.appendChild(opt);});
 function card(p,index){const tags=(p.applicationTags||[]).map(x=>`<span>${term(x)}</span>`).join(''); const status=p.status?`<em class="product-status">${p.status}</em>`:''; const priority=index===0?'loading="eager" fetchpriority="high"':'loading="lazy"'; return `<article id="${p.slug}" class="matrix-card cf-product-card"><div class="product-image-panel">${status}<img src="/${p.image}" alt="${p.imageAlt||`${p.model} ${p.name_en} molded substrate reference`}" width="240" height="240" ${priority} decoding="async"></div><div class="matrix-body"><span>${p.model}</span><h2>${p.name_en}</h2><p>${p.description||''}</p><div class="tag-row">${tags}</div><dl><dt>${t.category}</dt><dd>${term(p.category)||'-'}</dd><dt>${t.size}</dt><dd>${p.size||'-'}</dd><dt>${t.tray}</dt><dd>${p.trayFit||'-'}</dd><dt>${t.best}</dt><dd>${p.bestFor||'-'}</dd><dt>${t.carton}</dt><dd>${p.cartonQty||'-'}</dd><dt>${t.moq}</dt><dd>${p.moq||'-'}</dd></dl>${p.positioningNote?`<p class="position-note-small">${p.positioningNote}</p>`:''}<button class="quick-view" type="button" data-model="${p.model}" aria-expanded="false">${t.quick}</button><div class="quick-view-panel" hidden></div><a class="btn btn-primary" href="/${lang==='en'?'':lang+'/'}contact/">${t.quote}</a></div></article>`;}
 function filtered(){
   const q=normalize(productFilter?.value.trim()||'').replace(/^cf[\s-]*(\d+[a-z]?)$/, 'cf-$1');
   const cat=categoryFilter?.value||'';
   return products.filter(p=>{
     const tags=p.applicationTags||[];
     if ((currentApp&&!tags.includes(currentApp)) || (cat&&p.category!==cat)) return false;
     if (!q) return true;
     const labels=lang==='es' ? [term(p.category),...tags.map(term),tags.includes('Hydroponic')?'hidropónico hidropónica':''].join(' ') : '';
     return normalize(JSON.stringify(p)+' '+labels).includes(q);
   });
 }
 function renderCompare(items){if(!compareBody)return; const technicalCells=p=>lang==='en'?`<td>Batch/project specific; request current evidence.</td><td>${p.cartonQty||'-'}<br><small>${p.moq||'-'}</small></td>`:''; compareBody.innerHTML=items.map(p=>`<tr><td><strong>${p.model}</strong></td><td>${p.name_en}</td><td>${p.size||'-'}</td><td>${p.trayFit||'-'}</td><td>${(p.applicationTags||[]).map(term).join(' / ')}</td>${technicalCells(p)}</tr>`).join(''); if(!window.matchMedia('(max-width: 700px)').matches)return; let mobile=document.getElementById('mobileCompareCards'); if(!mobile){mobile=document.createElement('div'); mobile.id='mobileCompareCards'; mobile.className='mobile-compare-cards'; const wrap=compareBody.closest('.compare-table-wrap'); if(wrap) wrap.insertAdjacentElement('afterend', mobile);} const technicalDetails=p=>lang==='en'?`<dt>Technical data</dt><dd>Batch/project specific; request current evidence.</dd><dt>${t.carton}</dt><dd>${p.cartonQty||'-'}</dd><dt>${t.moq}</dt><dd>${p.moq||'-'}</dd>`:''; mobile.innerHTML=items.map(p=>`<article class="mobile-compare-card"><div><strong>${p.model}</strong><span>${p.name_en}</span></div><dl><dt>${t.size}</dt><dd>${p.size||'-'}</dd><dt>${t.tray}</dt><dd>${p.trayFit||'-'}</dd><dt>${lang==='es'?'Uso':'Application'}</dt><dd>${(p.applicationTags||[]).map(term).join(' / ')||'-'}</dd>${technicalDetails(p)}</dl></article>`).join('');}
 function quickPanel(p){return `<b>${t.more}</b><ul class="quick-list"><li><strong>${t.material}:</strong> ${p.material||''}</li><li><strong>${t.packaging}:</strong> ${p.packaging||''}</li><li><strong>Carton note:</strong> ${p.cartonNote||'Final carton quantity may vary by carton size and packaging format.'}</li><li><strong>Technical data:</strong> Batch/project specific; request the current report and agree the sample protocol.</li><li><strong>${t.docs}:</strong> ${(p.certifications||[]).join(' / ')}</li></ul><div class="mini-gallery">${(p.gallery||[p.image]).slice(0,3).map((img,i)=>`<img src="/${img}" alt="${p.model} ${p.name_en} ${i===0?(p.imageType||'product reference'):i===1?'packaging reference':'application reference'}" width="240" height="240" loading="lazy" decoding="async">`).join('')}</div>`;}
 function bind(){grid.querySelectorAll('.quick-view').forEach(btn=>btn.addEventListener('click',()=>{const panel=btn.nextElementSibling; const open=btn.getAttribute('aria-expanded')==='true'; if(!open&&!panel.hasChildNodes()){const product=products.find(p=>p.model===btn.dataset.model); if(product)panel.innerHTML=quickPanel(product);} btn.setAttribute('aria-expanded',String(!open)); btn.textContent=open?t.quick:t.close; panel.hidden=open;}));}
 function render(){const items=filtered(); grid.innerHTML=items.map(card).join('')||(lang==='es'?'<p>No se encontraron modelos.</p>':'<p>No matching products found.</p>'); renderCompare(items); bind();}
 appButtons.forEach(btn=>btn.addEventListener('click',()=>{currentApp=btn.dataset.app||''; appButtons.forEach(b=>b.classList.remove('active')); btn.classList.add('active'); render();})); productFilter?.addEventListener('input',render); categoryFilter?.addEventListener('change',render); render();
}
loadProducts();
