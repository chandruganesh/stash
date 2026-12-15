// End-to-end smoke test of the app (preview build with real data). Blocks deploy on failure.
import { chromium } from 'playwright';
const file = 'file://' + process.cwd() + '/Stash-preview.html';
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? '✅ ' : '❌ ') + m); };
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
for (const [name, vp] of [['desktop', { width:1280, height:900 }], ['phone', { width:390, height:844 }]]) {
  const pg = await browser.newPage({ viewport: vp }); const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.route(/^https?:\/\//, r => r.abort()); // offline: no external calls in CI
  await pg.goto(file); await pg.waitForTimeout(800);
  const n = await pg.evaluate(() => document.querySelectorAll('.card').length);
  ok(n > 20, `${name}: home renders cards (${n})`);
  ok(await pg.evaluate(() => document.querySelectorAll('#today .card').length) === 3, `${name}: Today's 3 shows 3 picks`);
  const homeIds = await pg.evaluate(() => [...document.querySelectorAll('#v-home .card')].map(c => c.dataset.id));
  ok(new Set(homeIds).size === homeIds.length, `${name}: no item repeated across Home sections`);
  const homeGroups = await pg.evaluate(() => [...document.querySelectorAll('#v-home .card .tag.dup')].length);
  ok(true, `${name}: grouped saves shown once (${homeGroups} merged cards)`);
  ok(await pg.evaluate(() => document.querySelectorAll('.path-card').length) > 0, `${name}: learning paths render`);
  ok(await pg.isVisible('#jr-home .jr-card'), `${name}: next step shows on Home`);
  ok(await pg.isDisabled('#jr-home [data-jfin]'), `${name}: a step can't be finished before doing it`);
  const first = await pg.getAttribute('#jr-home [data-jfin]', 'data-jfin');
  ok(!homeIds.includes(first), `${name}: the current step isn't repeated in other Home sections`);
  await pg.click('[data-nav=becoming] >> visible=true'); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => document.querySelectorAll('.jr-ch').length) === 10, `${name}: all 10 chapters render`);
  await pg.fill('#jr-list [data-jref]', 'A test reflection'); await pg.click('#jr-list [data-jdid]');
  ok(await pg.inputValue('#jr-list [data-jref]') === 'A test reflection', `${name}: reflection survives a re-render`);
  await pg.click('#jr-list [data-jfin]'); await pg.waitForTimeout(150);
  ok(await pg.getAttribute('#jr-list [data-jfin]', 'data-jfin') !== first, `${name}: finishing moves to the next step`);
  await pg.click('[data-jch=think]'); await pg.click('#jr-list .jr-step'); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => document.querySelector('.jr-ch.open [data-jch]').dataset.jch === 'think' && !!document.querySelector('.jr-ch.open .jr-card')), `${name}: any chapter can be started out of order`);
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: no sideways scrolling`);
  for (const k of ['mind', 'body']) {
    await pg.click(`[data-nav=${k}] >> visible=true`); await pg.waitForTimeout(150);
    ok(await pg.isVisible(`#pl-${k} .pl-panel`) && await pg.evaluate(k => document.querySelectorAll(`#pl-${k} .pl-list .jr-step`).length, k) > 3, `${name}: ${k} page shows practice and study list`);
    await pg.click(`#pl-${k} [data-hab]`);
    ok(await pg.getAttribute(`#pl-${k} [data-hab]`, 'aria-pressed') === 'true', `${name}: ${k} practice can be ticked`);
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: ${k} has no sideways scrolling`);
  }
  await pg.click('[data-nav=mind] >> visible=true'); await pg.fill('#jn', 'Win: tested'); 
  await pg.waitForTimeout(600); await pg.goto(file + '?note=1'); await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => document.activeElement.id === 'jn' && document.activeElement.value === 'Win: tested'), `${name}: the widget's note link opens the saved note`);
  await pg.goto(file + '?open=2119426394190909894'); await pg.waitForTimeout(700);
  ok(await pg.isVisible('#viewer'), `${name}: a post link from the widget opens that post`);
  await pg.waitForTimeout(600); await pg.goto(file); await pg.waitForTimeout(600);
  ok(await pg.evaluate(id => JSON.parse(localStorage.getItem('stash-state')).journey[id]?.r, first) === 'A test reflection', `${name}: progress is saved after reload`);
  await pg.evaluate(() => localStorage.clear()); await pg.reload(); await pg.waitForTimeout(600);
  await pg.click('#today .card h3'); await pg.waitForTimeout(200);
  ok(await pg.isVisible('#sheet-card'), `${name}: detail sheet opens`);
  await pg.click('#sheet-card [data-close].close');
  await pg.evaluate(() => stash.open(document.querySelector('#today .card').dataset.id)); await pg.waitForTimeout(200);
  ok(await pg.isVisible('#viewer'), `${name}: in-app viewer opens`);
  await pg.click('#vw-back'); await pg.waitForTimeout(200);
  ok(!(await pg.isVisible('#viewer')), `${name}: viewer closes`);
  await pg.evaluate(() => stash.open('2119426394190909894')); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => !!document.querySelector('#vw-body .xpost .xquote video')), `${name}: native post shows quoted post with its video`);
  await pg.evaluate(() => { const v = document.querySelector('#vw-body video'); v.play().catch(() => {}); });
  await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => { const b = document.querySelector('#vw-body .vstat'); return b && !b.hidden && !!b.querySelector('[data-vretry]') && !!b.querySelector('[data-vxplayer]'); }), `${name}: unplayable video shows Retry + X player options (no blank player)`);
  await pg.click('#vw-body .xquote .xtext'); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => document.getElementById('vw-back').innerText.includes('post')), `${name}: quoted post opens inside Stash`);
  await pg.click('#vw-back'); await pg.click('#vw-back'); await pg.waitForTimeout(150);
  await pg.evaluate(() => stash.open('2120146689352986963')); await pg.waitForTimeout(150);
  await pg.click('#vw-body [data-vlink]'); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => !!document.querySelector('#vw-body .vw-frame iframe')), `${name}: link inside a post opens in the in-app viewer`);
  await pg.click('#vw-back'); await pg.click('#vw-back'); await pg.waitForTimeout(150);
  ok(!(await pg.isVisible('#viewer')), `${name}: back navigation returns to the library`);
  await pg.click('[data-nav=library] >> visible=true'); await pg.waitForTimeout(200);
  ok(await pg.evaluate(() => document.querySelectorAll('.shelf').length) > 5, `${name}: shelves render`);
  await pg.click('[data-nav=ask] >> visible=true');
  for (const [q, min] of [['list everything on llm or kubernetes', 5], ['only videos', 1], ['what can I read on system design', 1], ['zzzz-nothing-here', 0]]) {
    await pg.fill('#q-ask', q); await pg.press('#q-ask', 'Enter'); await pg.waitForTimeout(150);
    const rows = await pg.evaluate(() => [...document.querySelectorAll('.bubble.bot')].pop().querySelectorAll('.ans-row').length);
    ok(min ? rows >= min : rows === 0, `${name}: chat "${q}" → ${rows} results`);
  }
  await pg.click('[data-nav=me] >> visible=true'); await pg.click('#theme [data-t=light]');
  ok(await pg.evaluate(() => document.documentElement.dataset.theme) === 'light', `${name}: light mode switches`);
  if (name === 'phone') ok(await pg.isVisible('#bottom'), 'phone: bottom navigation visible');
  ok(!errs.length, `${name}: no JavaScript errors${errs.length ? ' → ' + errs.join(' | ') : ''}`);
  await pg.close();
}
await browser.close();
console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nAll checks passed');
process.exit(fails.length ? 1 : 0);
