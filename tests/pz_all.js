// node tests/pz_all.js [width] -> every build guide on the site: Full screen opens, the picture fills the stage, zoom and Next work, Esc closes.
const { chromium } = require('playwright');
const W = Number(process.argv[2] || 1300), H = W < 600 ? 844 : 860;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: W < 600 }); const p = await ctx.newPage();
  let errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/?preview=1#/'); await p.waitForTimeout(800);
  const counts = await p.evaluate(() => Object.fromEntries(Object.keys(RL.guides).filter(k => /^m/.test(k)).map(k => [k, RL.guides[k].steps.length])));
  let n = 0, bad = 0;
  for (const [m, c] of Object.entries(counts)) for (let i = 1; i <= c; i++) {
    await p.goto('http://localhost:8765/?preview=1#/m/' + m + '/' + i); await p.waitForTimeout(500);
    const k = await p.locator('.bg').count();
    for (let j = 0; j < k; j++) {
      errs = []; n++;
      const g = p.locator('.bg').nth(j); await g.scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
      const fs = g.getByRole('button', { name: /full screen/i });
      if (!(await fs.count())) { bad++; console.log(m, i, j, 'NO BUTTON'); continue; }
      const title = await g.locator('.xp-h h3').innerText();
      await fs.click(); await p.waitForTimeout(700);
      const svg = p.locator('.bg-full .bg-stage svg'); const box = await svg.boundingBox();
      const vb0 = await svg.getAttribute('viewBox');
      if (W >= 600) { await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.wheel(0, -300); }
      else await p.locator('.bg-full').getByRole('button', { name: 'Zoom in' }).click();
      await p.waitForTimeout(150); const vb1 = await svg.getAttribute('viewBox');
      const next = p.locator('.bg-full').getByRole('button', { name: /Next|Start over/ }); const nextVis = await next.isVisible();
      await next.click(); await p.waitForTimeout(700);
      if (n <= 3 || title === 'Seven-segment display') await p.screenshot({ path: `tests/out/pzall_${W}_${m}_${i}_${j}.png` });
      await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      const closed = !(await p.locator('.bg-full').count()) && !(await p.locator('.bg-holder').count()) && (await p.locator('.bg').count()) === k;
      const ok = box && box.height > (W < 600 ? 250 : 500) && vb1 !== vb0 && nextVis && closed && !errs.length;
      if (!ok) bad++;
      console.log((ok ? 'ok   ' : 'FAIL ') + m + ' step ' + i + ' · ' + title + (ok ? '' : ` box=${box && Math.round(box.height)} zoom=${vb1 !== vb0} next=${nextVis} closed=${closed} ${errs.join('|')}`));
    }
  }
  console.log(n, 'guides at', W, 'px;', bad, 'problems'); await b.close();
})();
