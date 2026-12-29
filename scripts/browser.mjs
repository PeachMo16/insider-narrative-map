// Optional visual smoke test with Playwright. One local file, external connections blocked.
import assert from 'node:assert/strict';
const pw = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.ENGINE || 'chromium';
const browser = await pw[engine].launch({headless:true,channel:process.env.CHANNEL || undefined});
try {
  for (const width of [1216, 768, 390, 320]) {
    const page = await browser.newPage({viewport:{width, height:823},offline:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())});
    await page.goto(new URL('../docs/timeline.html',import.meta.url).href);
    if (width===1216 && process.argv.includes('--preview')) await page.screenshot({path:'docs/preview.png'});
    assert.equal(await page.inputValue('#as-of'),'2026-03-10');
    await page.click('#later');
    await page.click('#unknown');
    assert.ok((await page.textContent('#answer')).includes('Exactly'));
    await page.click('#later');
    assert.equal(await page.inputValue('#as-of'),'2026-05-11');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
    await page.click('#review');
    for(const lang of ['en','zh-Hans']) {
      assert.equal(await page.getAttribute('html','lang'),lang);
      await page.click('#old');
      assert.equal(await page.locator('#track button').count(),3);
      await page.click('#next');
      assert.equal(await page.textContent('#day'),'11');
      await page.click('#new');
      for (const [i,date] of ['04','05','10','11','11'].entries()) {
        await page.locator('#track button').nth(i).click();
        assert.equal(await page.textContent('#day'),date);
      }
      await page.click('#only');
      assert.equal(await page.locator('#forms tbody tr').count(),20);
      await page.click('#all');
      assert.equal(await page.locator('#forms tbody tr').count(),31);
      if(!(await page.locator('#r10').evaluate(el=>el.open)))await page.click('#r10 summary');
      for(const [id,val] of Object.entries({LSI:'4.7',NuCrypt:'0.3',NHanced:'3.8'})) {
        await page.click('[data-id='+id+']');
        assert.ok((await page.textContent('#stats strong')).endsWith(val));
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
      }
      await page.click('#lang');
    }
    assert.deepEqual(errors,[]);
    console.log('OK',engine,width);
    await page.close();
  }
} finally {
  await browser.close();
}
