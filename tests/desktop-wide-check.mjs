import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const baseline = process.argv.includes('--baseline');
const output = path.resolve('docs/desktop-wide');
await mkdir(output, { recursive: true });
const version = await fetch('http://127.0.0.1:9223/json/version').then(r => r.json());
const socket = new WebSocket(version.webSocketDebuggerUrl);
await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }));
let serial = 0;
const pending = new Map();
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(String(data));
  if (!message.id) return;
  const entry = pending.get(message.id);
  pending.delete(message.id);
  if (message.error) entry.reject(message.error); else entry.resolve(message.result);
});
function send(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++serial; pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}
const { browserContextId } = await send('Target.createBrowserContext');
const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const command = (method, params) => send(method, params, sessionId);
await command('Page.enable');
await command('Runtime.enable');
async function evaluate(expression) {
  const result = await command('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
async function until(expression) {
  for (let i = 0; i < 150; i++) {
    try { if (await evaluate(`Boolean(${expression})`)) return; } catch { /* page navigating */ }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out: ${expression}`);
}
async function viewport(width) {
  await command('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
}
async function navigate(route, selector) {
  await command('Page.navigate', { url: `http://localhost:3000${route}` });
  await until(`document.readyState==='complete' && document.querySelector(${JSON.stringify(selector)})`);
  await evaluate('document.fonts.ready');
  await until(`Object.keys(document.querySelector(${JSON.stringify(selector)})).some(key=>key.startsWith('__reactFiber'))`);
  await evaluate(`document.getAnimations().forEach(animation=>{animation.pause();animation.currentTime=0});document.querySelector('nextjs-portal')?.style.setProperty('display','none')`);
  await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
}
async function capture(name, width) {
  const { data } = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: 1000, scale: 1 } });
  const bytes = Buffer.from(data, 'base64');
  await writeFile(path.join(output, name), bytes);
  return bytes;
}
const report = { desktop: [], mobile: [], heartbeat: [], navigation: [] };
try {
  for (const width of [375, 430, 768]) {
    await viewport(width);
    for (const [route, selector, name] of [['/search','.search-page','search'],['/library','.library-page','library'],['/saved','.storage-page','saved'],['/identify','.page-content','shape'],['/identify?mode=photo','.page-content','photo']]) {
      await navigate(route, selector);
      const bytes = await capture(`${baseline ? 'before' : 'after'}-${width}-${name}.png`, width);
      if (!baseline) {
        assert.equal(await evaluate(`getComputedStyle(document.querySelector('.desktop-footer')).display`), 'none');
        const old = await sharp(await readFile(path.join(output, `before-${width}-${name}.png`))).raw().toBuffer();
        const current = await sharp(bytes).raw().toBuffer();
        assert.ok(old.equals(current), `Mobile/tablet changed: ${width} ${name}`);
        report.mobile.push({ width, page: name, unchanged: true });
      }
    }
  }
  await viewport(1487); await navigate('/saved', '.storage-page');
  const saved = await evaluate(`JSON.stringify({shell:document.querySelector('.site-shell').getBoundingClientRect().width,body:document.querySelector('.storage-page .page-body').getBoundingClientRect().width})`);
  if (baseline) await writeFile(path.join(output, 'saved-layout.json'), saved);
  else assert.equal(await evaluate(`document.querySelector('.bottom-nav').dataset.page`), '/saved');
  if (baseline) { console.log('Saved before-change mobile/tablet screenshots and saved-page desktop dimensions.'); }
  else {
    for (const width of [1024, 1487, 1920]) {
      await viewport(width);
      for (const [route, selector, name] of [['/search','.search-page','search'],['/library','.library-page','library'],['/identify','.identify-page','identify']]) {
        await navigate(route, selector);
        const geometry = await evaluate(`(()=>{const shell=document.querySelector('.site-shell').getBoundingClientRect(),body=document.querySelector('${selector} .page-body').getBoundingClientRect();return {shell:shell.width,body:body.width,clientWidth:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,animations:[...document.querySelectorAll('${selector} .potion-motion')].map(e=>getComputedStyle(e).animationName)}})()`);
        assert.equal(geometry.shell, geometry.clientWidth); assert.ok(geometry.scroll <= width);
        assert.ok(geometry.body > width * .88, `${name} body is still narrow`);
        assert.ok(geometry.animations.length > 0 && geometry.animations.every(name => name === 'pc-potion-heartbeat'));
        await capture(`${width}-${name}.png`, width);
        report.desktop.push({ width, page: name, ...geometry });
      }
    }
    for (const [route, selector] of [['/','.pc-home'],['/search','.search-page'],['/library','.library-page'],['/saved','.storage-page'],['/identify','.page-content']]) {
      await viewport(1487); await navigate(route, selector);
      const heartbeat = await evaluate(`(()=>{const e=document.querySelector('${selector} .potion-motion')||document.querySelector('.pc-character');const a=e.getAnimations().find(a=>a.animationName==='pc-potion-heartbeat');if(!a)return null;a.pause();const frames=[0,800,1600,2400,3200,5800].map(t=>{a.currentTime=t;return Number(getComputedStyle(e).transform.match(/matrix\\(([^,]+)/)[1])});return {duration:a.effect.getTiming().duration,frames}})()`);
      assert.ok(heartbeat); assert.equal(heartbeat.duration, 5000);
      assert.deepEqual(heartbeat.frames, [1,1.06,1,1.04,1,1.06]);
      report.heartbeat.push({ page: route, ...heartbeat });
    }
    report.footer = [];
    for (const [route, selector] of [['/','.pc-home'],['/search','.search-page'],['/library','.library-page'],['/saved','.storage-page'],['/identify','.identify-page'],['/identify?mode=photo','.identify-page'],['/medicines/000000001','.page-content']]) {
      await viewport(1487); await navigate(route, selector);
      const footer = await evaluate(`(()=>{const e=document.querySelector('.desktop-footer');return {visible:getComputedStyle(e).display,count:[...document.querySelectorAll('footer')].filter(f=>getComputedStyle(f).display!=='none'&&f.getBoundingClientRect().width>0).length,hasDisclaimer:e.textContent.includes('식품의약품안전처'),art:e.querySelector('.pc-footerLand').getAttribute('src')}})()`);
      assert.equal(footer.visible,'block');assert.equal(footer.count,1);assert.ok(footer.hasDisclaimer);
      assert.equal(footer.art,'/assets/desktop/footer-land.png');
      if (route.startsWith('/identify')) {
        await until(`document.querySelector('.bottom-nav').dataset.page==='/identify'`);
        const width = await evaluate(`document.querySelector('.identify-page .identification-details').getBoundingClientRect().width`);
        assert.ok(width>1300);
        assert.equal(await evaluate(`getComputedStyle(document.querySelector('.identify-page .identification-details')).maxWidth`),'none');
        await evaluate(`window.scrollTo(0,document.documentElement.scrollHeight)`);
        await until(`[...document.querySelectorAll('.desktop-footer img')].every(i=>i.complete&&i.naturalWidth>0)`);
        const {data} = await command('Page.captureScreenshot',{format:'png'});
        await writeFile(path.join(output,route.includes('photo')?'1487-photo-footer.png':'1487-identify-footer.png'),Buffer.from(data,'base64'));
      }
      report.footer.push({page:route,...footer});
    }
    await navigate('/search', '.search-page');
    for (const [route, selector, expected] of [['/library','.library-page','wide'],['/saved','.storage-page','original'],['/','.pc-home','wide']]) {
      await evaluate(`document.querySelector('.bottom-nav a[href="${route}"]').click()`);
      await until(`location.pathname===${JSON.stringify(route)} && document.querySelector('${selector}') && getComputedStyle(document.querySelector('${selector}')).display!=='none'`);
      await until(`document.querySelector('.bottom-nav').dataset.page===${JSON.stringify(route)}`);
      await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
      const width = await evaluate(`document.querySelector('.site-shell').getBoundingClientRect().width`);
      if (expected === 'original') assert.equal(await evaluate(`document.querySelector('.site-shell').matches(':has(> .bottom-nav:is([data-page="/search"],[data-page="/library"]))')`), false);
      else assert.ok(width > 1400);
      report.navigation.push({ page: route, shellWidth: width });
    }
    await navigate('/search', '.search-page');
    assert.ok(['flex','inline-flex'].includes(await evaluate(`getComputedStyle(document.querySelector('.desktop-shape-search')).display`)));
    await evaluate(`document.querySelector('.desktop-shape-search').click()`);
    await until(`location.pathname==='/identify' && document.querySelector('.identify-form')`);
    report.navigation.push({ page: '/identify', fromShapeSearch: true });
    // Test data exists only in this disposable browser context, never in the app.
    const items = Array.from({length:6},(_,i)=>({id:String(i+1).padStart(9,'0'),name:`화면 확인용 항목 ${i+1}`,manufacturer:'레이아웃 테스트',source:'permit'}));
    await command('Page.addScriptToEvaluateOnNewDocument', { source: `
      const items=${JSON.stringify(items)};
      localStorage.setItem('yakmi:library:v1',JSON.stringify({entries:items.map(medicine=>({medicine,saved:true,favorite:false,updatedAt:'2026-12-11'})),recent:[],viewed:[]}));
      const originalFetch=window.fetch.bind(window);
      window.fetch=(input,...args)=>{
        const url=new URL(typeof input==='string'?input:input.url,location.href);
        if(url.pathname==='/api/medicines' && url.searchParams.get('q')==='UI_LAYOUT_ONLY')return Promise.resolve(new Response(JSON.stringify({items,page:1,pageSize:6,total:6}),{headers:{'content-type':'application/json'}}));
        return originalFetch(input,...args);
      };
    ` });
    for (const [route, selector, grid, expected, name] of [['/library','.library-page','.library-grid',3,'library'],['/search?q=UI_LAYOUT_ONLY','.search-page','.result-list',3,'search']]) {
      await navigate(route, selector); await until(`document.querySelectorAll('${grid} .medicine-card').length===6`);
      const columns = await evaluate(`getComputedStyle(document.querySelector('${grid}')).gridTemplateColumns.split(' ').length`);
      assert.equal(columns, expected);
      await capture(`1487-${name}-cards-TEST-ONLY.png`,1487);
    }
    await writeFile(path.join(output, 'browser-report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  }
} finally {
  await send('Target.disposeBrowserContext', { browserContextId }); socket.close();
}
