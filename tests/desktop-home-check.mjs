import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const origin = process.env.QA_ORIGIN ?? 'http://localhost:3000';
const out = path.resolve('docs/desktop-reference');
await mkdir(out, { recursive: true });
const version = await fetch('http://127.0.0.1:9223/json/version').then(r => r.json());
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
let serial = 0;
const pending = new Map();
const errors = [];
ws.addEventListener('message', ({ data }) => {
  const message = JSON.parse(String(data));
  if (message.id) {
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new Error(message.error.message)); else entry.resolve(message.result);
  }
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
});
function send(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++serial; pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}
const { browserContextId } = await send('Target.createBrowserContext');
const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const command = (method, params) => send(method, params, sessionId);
async function evaluate(expression) {
  const result = await command('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
async function until(expression) {
  for (let i = 0; i < 150; i++) {
    try { if (await evaluate(`Boolean(${expression})`)) return; } catch { /* navigating */ }
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error(`Timed out: ${expression}; ${await evaluate('JSON.stringify({url: location.href,title: document.title,body:document.body?.innerText})')}`);
}
async function navigate(route = '/') {
  await command('Page.navigate', { url: origin + route });
  await until(`document.readyState !== 'loading' && location.pathname === ${JSON.stringify(new URL(route, origin).pathname)} && document.querySelector('#main')`);
  const selector = { '/library': '.library-page', '/saved': '.storage-page', '/search': '.search-page' }[new URL(route, origin).pathname];
  if (selector) await until(`document.querySelector(${JSON.stringify(selector)}) && getComputedStyle(document.querySelector(${JSON.stringify(selector)})).display !== 'none'`);
  await evaluate('document.fonts.ready');
  await until(`!document.querySelector('.pc-home') || getComputedStyle(document.querySelector('.pc-home')).display === 'none' || [...document.querySelectorAll('.pc-home img')].every(image => image.complete && image.naturalWidth > 0)`);
  await until(`document.readyState === 'complete'`);
  if (route === '/') await until(`Object.keys(document.querySelector('.pc-home input')).some(key => key.startsWith('__reactProps'))`);
}
async function viewport(width, height = 1058) {
  await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
}
async function capture(name, width, height) {
  await evaluate(`document.querySelector('nextjs-portal')?.style.setProperty('display', 'none')`);
  const { data } = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height, scale: 1 } });
  await writeFile(path.join(out, name), Buffer.from(data, 'base64'));
  return Buffer.from(data, 'base64');
}
async function click(selector) {
  const point = await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  await command('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 });
  await command('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
}
await command('Page.enable'); await command('Runtime.enable');
const report = { sizes: [], links: [], errors };
try {
  for (const width of [1487, 1024, 1920]) {
    await viewport(width, Math.ceil(width / 1487 * 1058)); await navigate();
    const geometry = await evaluate(`(()=>{const root=document.querySelector('.pc-home'); const r=root.getBoundingClientRect(); const form=root.querySelector('form').getBoundingClientRect(); return {width:innerWidth,scroll:document.documentElement.scrollWidth,root:{x:r.x,y:r.y,width:r.width,height:r.height},form:{x:form.x,y:form.y,width:form.width},visible:getComputedStyle(root).display}})()`);
    assert.equal(geometry.visible, 'block'); assert.equal(geometry.scroll, width);
    assert.ok(Math.abs(geometry.root.width - width) < 1);
    assert.ok(Math.abs(geometry.form.y - width / 1487 * 437) < 1);
    await capture(`${width}-home.png`, width, Math.ceil(width / 1487 * 1058));
    report.sizes.push(geometry);
  }
  await viewport(1487); await navigate();
  if (!process.argv.includes('--visual-only')) {
    await command('Page.bringToFront');
    await click('.pc-home input[name=q]');
    await command('Input.insertText', { text: '타이레놀' });
    assert.equal(await evaluate(`document.querySelector('.pc-home input[name=q]').value`), '타이레놀');
    await click('.pc-home button[type=submit]');
    await until(`location.pathname === '/search' && new URLSearchParams(location.search).get('q') === '타이레놀'`);
    report.search = await evaluate('location.pathname + location.search');
    for (const route of ['/library', '/saved', '/search']) {
      await navigate();
      await click(`.pc-home header nav a[href="${route}"]`);
      await until(`location.pathname === ${JSON.stringify(route)} && getComputedStyle(document.querySelector('.site-masthead')).display !== 'none'`);
      const routeSelector = { '/library': '.library-page', '/saved': '.storage-page', '/search': '.search-page' }[route];
      await until(`document.querySelector(${JSON.stringify(routeSelector)}) && getComputedStyle(document.querySelector(${JSON.stringify(routeSelector)})).display !== 'none'`);
      await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
      const appearance = `JSON.stringify(['.site-shell','.site-masthead','.site-footer','.bottom-nav'].map(selector=>{const element=document.querySelector(selector), style=getComputedStyle(element);return {selector,width:element.getBoundingClientRect().width,background:style.backgroundColor,display:style.display,padding:style.padding}}))`;
      const afterClick = await evaluate(appearance);
      await navigate(route);
      const direct = await evaluate(appearance);
      assert.equal(afterClick, direct, `${route}: homepage styling leaked after menu navigation`);
      report.links.push(route);
    }
    for (const width of [375, 430, 768]) {
      await viewport(width, 900); await navigate();
      assert.equal(await evaluate(`getComputedStyle(document.querySelector('.pc-home')).display`), 'none');
      await evaluate(`document.getAnimations().forEach(animation=>{animation.pause();animation.currentTime=0})`);
      const current = await capture(`${width}-unchanged.png`, width, 900);
      await evaluate(`document.querySelector('.pc-home').style.display='none'; [...document.styleSheets].filter(sheet=>sheet.href?.includes('desktop-homepage_css')).forEach(sheet=>sheet.disabled=true)`);
      const baseline = await capture(`${width}-without-desktop-css.png`, width, 900);
      const a = await sharp(current).raw().toBuffer(), b = await sharp(baseline).raw().toBuffer();
      assert.ok(a.equals(b), `${width}: desktop stylesheet changed the mobile/tablet screenshot`);
      report.sizes.push({ width, pcHomeHidden: true, unchangedPixels: true });
      await evaluate(`[...document.styleSheets].filter(sheet=>sheet.href?.includes('desktop-homepage_css')).forEach(sheet=>sheet.disabled=false); document.querySelector('.pc-home').style.removeProperty('display')`);
    }
  }
  await writeFile(path.join(out, 'browser-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  console.log(await evaluate(`JSON.stringify({width:innerWidth,root:document.querySelector('.pc-home')?.getBoundingClientRect(),display:document.querySelector('.pc-home')&&getComputedStyle(document.querySelector('.pc-home')).display,images:[...document.querySelectorAll('.pc-home img')].map(i=>({src:i.getAttribute('src'),complete:i.complete,w:i.naturalWidth,loading:i.loading})),sheets:[...document.styleSheets].map(s=>s.href)})`));
  await capture('debug.png',1487,1058);
  throw error;
} finally {
  await send('Target.disposeBrowserContext', { browserContextId }); ws.close();
}
