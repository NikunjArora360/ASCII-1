// Runs the real tool in Chromium: opening files, fonts, drawing and export.
// Needs Playwright; skipped when it isn't installed. KEEP=folder saves the pictures.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* skipped below */ }

test('picture tool in a browser', { skip: chromium ? false : 'Playwright is not installed' }, async t => {
  const root = new URL('../', import.meta.url);
  const server = http.createServer(async (req, res) => {
    if (req.url === '/') return res.setHeader('content-type', 'text/html').end('<!doctype html><title>test</title>');
    try {
      const body = await readFile(new URL('.' + req.url, root));
      res.setHeader('content-type', 'text/javascript').end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch();
  t.after(async () => { await browser.close(); server.close(); });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);

  const out = await page.evaluate(async () => {
    const { PictureTool, STYLES, TEMPLATES } = await import('/src/index.js');
    const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 800 }), g = c.getContext('2d');
    g.fillStyle = '#0a0d24'; g.fillRect(0, 0, 1200, 800);
    const f = g.createRadialGradient(500, 300, 10, 600, 400, 320);
    f.addColorStop(0, '#fff6d8'); f.addColorStop(0.4, '#57c7f2'); f.addColorStop(1, '#2a1f6e');
    g.fillStyle = f; g.beginPath(); g.arc(600, 400, 290, 0, 7); g.fill();
    g.strokeStyle = '#ffb45e'; g.lineWidth = 30; g.beginPath(); g.ellipse(600, 400, 480, 120, -0.35, 0, Math.PI); g.stroke();
    const blob = await new Promise(r => c.toBlob(r));
    const file = new File([blob], 'planet.png', { type: 'image/png' });
    const code = async fn => { try { await fn(); return 'none'; } catch (e) { return e.code || String(e); } };
    localStorage.clear();

    const tool = new PictureTool({ plan: 'free' }), r = { styles: [], errors: {} };
    r.errors.none = await code(() => tool.exportPng());
    r.errors.text = await code(() => tool.open(new File(['x'], 'a.txt', { type: 'text/plain' })));
    r.errors.broken = await code(() => tool.open(new File(['x'], 'a.png', { type: 'image/png' })));
    await tool.open(file);
    for (const s of STYLES) {
      if (s.id === 'custom') continue;
      tool.set({ style: s.id });
      const t0 = performance.now(), canvas = tool.draw(document.createElement('canvas')), ms = Math.round(performance.now() - t0);
      const { name, blob: png } = await tool.exportPng();
      const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let lit = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 120) lit++;
      const url = await new Promise(k => { const fr = new FileReader(); fr.onload = () => k(fr.result); fr.readAsDataURL(png); });
      r.styles.push({ id: s.id, name, ms, w: canvas.width, h: canvas.height, lit: lit / (d.length / 4), text: tool.exportText().text, url });
    }
    r.leftAfterOnePicture = tool.picturesLeft;
    const t0 = performance.now(); r.previews = tool.previews().length; r.previewMs = Math.round(performance.now() - t0);
    r.templates = tool.templatePreviews().filter(t => t.canvas.width > 50).length; r.templateCount = TEMPLATES.length;
    tool.set({ style: 'custom', custom: '🔥💧' });
    tool.draw(document.createElement('canvas')); // free users can look
    r.errors.custom = await code(() => tool.exportPng());
    const pro = new PictureTool({ plan: 'pro' });
    await pro.open(file); pro.set({ style: 'custom', custom: '🔥💧' });
    r.errors.customPro = await code(() => pro.exportPng());
    localStorage.setItem('ascii-pictures', JSON.stringify({ ...JSON.parse(localStorage.getItem('ascii-pictures')), count: 1 }));
    tool.applyTemplate('newsprint');
    for (let i = 0; i < 19; i++) { await tool.open(file); tool.exportText(); }
    r.errors.sameAgain = await code(() => tool.exportPng());
    await tool.open(file);
    r.errors.limit = await code(() => tool.exportPng());
    return r;
  });

  assert.deepEqual(out.errors, { none: 'no-picture', text: 'not-a-picture', broken: 'unreadable', custom: 'upgrade', customPro: 'none', sameAgain: 'none', limit: 'limit' });
  assert.equal(out.leftAfterOnePicture, 19);
  assert.equal(out.previews, out.styles.length + 1);
  assert.equal(out.templates, out.templateCount);
  for (const s of out.styles) {
    assert.equal(s.name, `planet-${s.id}.png`);
    assert.ok(s.w * s.h <= 1280 * 720, `${s.id} is within 720p`);
    assert.ok(s.lit > 0.002 && s.lit < 0.98, `${s.id} draws something (${s.lit})`);
    assert.ok(s.text.trim().length > 50, `${s.id} has text`);
    t.diagnostic(`${s.id}: ${s.w}x${s.h}, ${s.ms} ms`);
    if (process.env.KEEP) {
      await writeFile(`${process.env.KEEP}/${s.name}`, Buffer.from(s.url.split(',')[1], 'base64'));
      await writeFile(`${process.env.KEEP}/${s.id}.txt`, s.text);
    }
  }
  t.diagnostic(`previews: ${out.previewMs} ms`);
});
