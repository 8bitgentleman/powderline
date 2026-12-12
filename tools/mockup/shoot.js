// usage: node shoot.js shots.json outdir
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
const [,, shotsFile, outDir] = process.argv;
const shots = JSON.parse(fs.readFileSync(shotsFile, 'utf8'));
const layer = fs.readFileSync(__dirname + '/layer.js', 'utf8');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const sh of shots) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
    const page = await ctx.newPage();
    page.on('console', m => console.log('console', sh.name, m.text())); page.on('pageerror', e => console.log('pageerror', sh.name, e.message));
    await page.goto('file://' + __dirname + '/game.html');
    await page.waitForTimeout(300);
    const url = await page.evaluate(({ sh, layer }) => {
      window.SHOT = sh;
      if (sh.after) eval(layer);
      const ci = COURSES.findIndex(c => c.id === sh.course);
      for (const [a, b] of sh.replace || []) { if (!COURSES[ci].script.includes(a)) console.log('MISSING', a); COURSES[ci].script = COURSES[ci].script.replace(a, b); }
      GAME._courses[ci] = null;
      window.renderFrameReal = window.renderFrameReal || renderFrame;
      renderFrame = () => {};
      GAME.start(ci, true); GAME.state = 'menu'; MENU.hide && MENU.hide();
      const G = GAME.G, r = G.run.rider;
      let guard = 0;
      while (r.s < sh.s && guard++ < 120 * 300 && !G.run.done) { stepRun(G.run, botInput(G.C, r, 'pro', G.mem)); handleEvents(G); }
      { const P = trackPoint(G.C, r.s, sh.lat || 0); r.x = r.px = P.x; r.y = r.py = P.y; }
      renderFrame = window.renderFrameReal;
      G.chunkBudget = 3; for (let k = 0; k < 40; k++) { stepParticles(1 / 60); stepEmitters(G.W, r, 1 / 60); interp(G, 1); updateCam(G, 1 / 60, k === 0); renderFrame(G, 1 / 60); }
      return V.cv.toDataURL();
    }, { sh, layer });
    fs.writeFileSync(`${outDir}/${sh.name}.png`, Buffer.from(url.split(',')[1], 'base64'));
    await ctx.close();
  }
  await browser.close();
})();
