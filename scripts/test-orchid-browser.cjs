const {chromium} = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');

const root = process.cwd();
const output = process.env.ORCHID_QA_OUTPUT || path.join(os.tmpdir(),'mccs-orchid-qa');
const types = {'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const server = http.createServer((request,response) => {
  try {
    let file = path.resolve(root,'.'+decodeURIComponent(new URL(request.url,'http://localhost').pathname));
    const relative = path.relative(root,file);
    if (relative.startsWith('..') || path.isAbsolute(relative)) { response.writeHead(403); return response.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file,'index.html');
    if (!fs.existsSync(file)) { response.writeHead(404); return response.end(); }
    response.setHeader('Content-Type',types[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(response);
  } catch { response.writeHead(400); response.end(); }
});

(async () => {
  let browser;
  const results=[];
  try {
    fs.mkdirSync(output,{recursive:true});
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({channel:'chrome',headless:true});
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('https://**/*', route=>route.abort());
    const prefixes=['','/cn','/es','/ar'];
    for (const width of [1440,390,320]) {
      await page.setViewportSize({width,height:900});
      for (const prefix of prefixes) {
        const article=prefix+'/insights/phalaenopsis-propagation-plugs/';
        const response=await page.goto(base+article);
        assert.equal(response.status(),200);
        assert.equal(await page.locator('h1').count(),1);
        await page.locator('.language-select').waitFor();
        for (const image of await page.locator('main img').all()) {
          await image.scrollIntoViewIfNeeded();
          await image.evaluate(img=>img.decode());
          assert.equal(await image.evaluate(img=>img.naturalWidth>0 && img.getBoundingClientRect().height>0),true);
        }
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),article+' overflows at '+width);
        assert.equal(await page.locator('link[hreflang]').count(),5);
        if(width<600) {
          await page.locator('.mobile-menu-toggle').click();
          assert.equal(await page.locator('.mobile-menu-toggle').getAttribute('aria-expanded'),'true');
          await page.locator('.mobile-menu-toggle').click();
        }
        await page.evaluate(()=>scrollTo(0,0));
        await page.screenshot({path:path.join(output,(prefix.slice(1)||'en')+'-'+width+'.png'),fullPage:true});
        if(width===1440) {
          const next=prefixes[(prefixes.indexOf(prefix)+1)%4];
          await page.locator('.language-select').selectOption(next+'/insights/phalaenopsis-propagation-plugs/');
          await page.waitForURL(base+next+'/insights/phalaenopsis-propagation-plugs/');
        }
        results.push({article,width,pass:true});
      }
    }
    await page.setViewportSize({width:390,height:900});
    for(const prefix of prefixes) {
      const catalog=await page.goto(base+prefix+'/products/');
      assert.equal(catalog.status(),200);
      const link=page.locator(`a[href="${prefix}/insights/phalaenopsis-propagation-plugs/"]`).first();
      await link.click();
      await page.waitForURL(base+prefix+'/insights/phalaenopsis-propagation-plugs/');
      await page.locator(`a[href="${prefix}/products/cf-060b/"]`).first().click();
      await page.waitForURL(base+prefix+'/products/cf-060b/');
      await page.locator(`a[href="${prefix}/contact/#model=CF-060B"]`).first().click();
      await page.waitForURL(base+prefix+'/contact/#model=CF-060B');
      await page.locator('[name="requested_model"]').waitFor({state:'attached'});
      assert.equal(await page.locator('[name="requested_model"]').inputValue(),'CF-060B');
      assert.match(await page.locator('[name="message"]').inputValue(),/CF-060B/);
      results.push({prefix,journey:'catalog > article > model > prefilled inquiry',pass:true});
    }
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(results,null,2));
    console.log(`PASS: ${results.length} orchid viewport and buyer-journey checks. Screenshots: ${output}`);
  } finally {
    if(browser) await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
