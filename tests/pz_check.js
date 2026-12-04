// node tests/pz_check.js m07 3 -> exercises the build guide's full screen + pan/zoom (desktop and phone)
const { chromium, devices } = require('playwright');
const [M, STEP] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 1300, height: 860 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/?preview=1#/m/' + M + '/' + STEP); await p.waitForTimeout(900);
  const g = p.locator('.bg').first(); await g.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
  await g.getByRole('button', { name: /Next/ }).click(); await p.waitForTimeout(900);
  await g.screenshot({ path: 'tests/out/pz_inline.png' });
  const svg = g.locator('.bg-stage svg'); const vb = () => svg.getAttribute('viewBox');
  console.log('inline vb', await vb());
  const bx = await svg.boundingBox();
  await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.mouse.down(); await p.mouse.move(bx.x + bx.width / 2 - 120, bx.y + bx.height / 2 - 40, { steps: 6 }); await p.mouse.up();
  console.log('after drag', await vb());
  await g.getByRole('button', { name: 'Zoom in' }).click(); console.log('after +', await vb());
  await g.getByRole('button', { name: /full screen/i }).click(); await p.waitForTimeout(900);
  const f = p.locator('.bg-full'); console.log('full?', await f.count(), 'vb', await vb());
  await p.screenshot({ path: 'tests/out/pz_full.png' });
  const fb = await svg.boundingBox(); console.log('svg box', JSON.stringify(fb));
  await p.mouse.move(fb.x + fb.width * 0.6, fb.y + fb.height * 0.55);
  for (let i = 0; i < 5; i++) { await p.mouse.wheel(0, -120); await p.waitForTimeout(60); }
  console.log('after wheel', await vb()); await p.waitForTimeout(300);
  await p.screenshot({ path: 'tests/out/pz_full_zoom.png' });
  await g.getByRole('button', { name: /Next/ }).click(); await p.waitForTimeout(900); console.log('next step vb', await vb());
  await p.screenshot({ path: 'tests/out/pz_full_next.png' });
  await p.keyboard.press('Escape'); await p.waitForTimeout(500); console.log('closed?', await p.locator('.bg-full').count(), 'holder', await p.locator('.bg-holder').count());
  // phone
  const ctx = await b.newContext({ ...devices['iPhone 13'] }); const q = await ctx.newPage(); q.on('pageerror', e => errs.push(e.message));
  await q.goto('http://localhost:8765/?preview=1#/m/' + M + '/' + STEP); await q.waitForTimeout(900);
  const h = q.locator('.bg').first(); await h.scrollIntoViewIfNeeded(); await q.waitForTimeout(600);
  await h.getByRole('button', { name: /Next/ }).click(); await q.waitForTimeout(700);
  await h.getByRole('button', { name: /full screen/i }).click(); await q.waitForTimeout(900);
  await q.screenshot({ path: 'tests/out/pz_phone.png' });
  // pinch via CDP touch
  const s = await h.locator('.bg-stage svg').boundingBox(); const cdp = await ctx.newCDPSession(q);
  const cx = s.x + s.width / 2, cy = s.y + s.height / 2;
  const tp = (d) => [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(30) });
  for (let d = 40; d <= 110; d += 10) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(d) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await q.waitForTimeout(300);
  console.log('phone after pinch', await h.locator('.bg-stage svg').getAttribute('viewBox'));
  await q.screenshot({ path: 'tests/out/pz_phone_pinch.png' });
  console.log(errs.join('\n') || 'no page errors'); await b.close();
})();
