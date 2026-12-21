import { chromium, webkit } from 'playwright';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const local = file => new URL(file,import.meta.url);
for (const engine of [chromium,webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({offline:engine===chromium});
    const errors = [];
    await page.route(/^https?:/, route => { errors.push('Unexpected HTTP request'); return route.abort(); });
    page.on('pageerror',e=>errors.push(e.message));
    for(const [view,width,height] of [['desktop',1440,960],['mobile',390,844],['small',320,720],['tablet',820,1000]]){
      await page.setViewportSize({width,height});
      for (const screen of ['home','gameplay','results']) {
        await page.goto(local('index.html').href+'#'+screen);
        await page.waitForSelector('.'+screen+'-screen');
        const metrics = await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
        console.log(engine.name(),screen,view,metrics);
        assert.equal(metrics[0],width);
        if(engine===chromium && ['desktop','mobile'].includes(view))
          await page.screenshot({path:fileURLToPath(local(screen+'-'+view+'.png')),fullPage:true});
      }
    }
    await page.locator('#missed').check();
    assert.equal(await page.locator('.row:visible').count(),1);
    await page.locator('.incorrect summary').press('Enter');
    assert.ok(await page.locator('.incorrect .expanded').isVisible());
    await page.locator('.secondary').click();
    await page.locator('[data-wildlife]').click();
    await page.locator('.hint summary').press('Enter');
    assert.ok(await page.locator('.hint p').isVisible());
    await page.locator('#answer').fill('Zebra');
    await page.locator('#answer').press('Enter');
    await page.waitForSelector('.results-screen');
    if(engine===chromium){
      await page.setViewportSize({width:1560,height:1010});
      await page.goto(local('compare.html').href);
      for (const screen of ['home','gameplay','results'])
        await page.locator('#'+screen).screenshot({path:fileURLToPath(local(screen+'-pair.png'))});
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
}
