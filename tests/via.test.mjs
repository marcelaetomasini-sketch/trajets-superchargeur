// Test de bout en bout : ouvre index.html dans Chromium (Playwright) avec toutes les API réseau simulées.
// Lancer : npm test   (ou : node --test tests/)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('..', import.meta.url));

// ---------- géométrie simulée ----------
const R = 6371, rad = d => d * Math.PI / 180;
const hav = (a, b) => { const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]); const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const FROM = [40.0, -3.0], VIA = [40.3, 0.0], TO = [40.0, 3.0];
// Superchargeurs posés sur le trajet Salida → Zaragoza(fictif) → Destino, environ tous les 0,5° de longitude
const STATIONS = [];
for (let lng = -2.5; lng <= 2.5; lng += 0.5) {
  const [a, b] = lng <= 0 ? [FROM, VIA] : [VIA, TO];
  const t = (lng - a[1]) / (b[1] - a[1]);
  const [lat] = lerp(a, b, t);
  STATIONS.push({ status: 'OPEN', name: `SC ${lng}`, gps: { latitude: lat, longitude: lng }, address: { country: 'Spain', region: 'Europe', city: 'X' }, stallCount: 8, powerKilowatt: 150, otherEVs: true });
}

function osrmReply(url) {
  const coords = decodeURIComponent(new URL(url).pathname.split('/driving/')[1]).split(';').map(s => { const [lng, lat] = s.split(',').map(Number); return [lat, lng]; });
  const geometry = [], legs = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const a = coords[i], b = coords[i + 1], n = 40;
    for (let k = i ? 1 : 0; k <= n; k++) geometry.push(lerp(a, b, k / n));
    const d = hav(a, b) * 1000;
    legs.push({ distance: d, duration: d / (100 / 3.6) });
  }
  const distance = legs.reduce((s, l) => s + l.distance, 0), duration = legs.reduce((s, l) => s + l.duration, 0);
  return { code: 'Ok', routes: [{ distance, duration, legs, geometry: { type: 'LineString', coordinates: geometry.map(([lat, lng]) => [lng, lat]) } }] };
}

let server, base, browser;
before(async () => {
  server = http.createServer(async (req, res) => {
    try { res.setHeader('Content-Type', 'text/html'); res.end(await readFile(ROOT + 'index.html')); }
    catch { res.statusCode = 500; res.end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

async function openApp() {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const osrmCalls = [];
  await page.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(base) || u.includes('unpkg.com/leaflet')) return route.continue();
    if (u.includes('router.project-osrm.org')) { osrmCalls.push(u); return route.fulfill({ json: osrmReply(u) }); }
    if (u.includes('supercharge.info')) return route.fulfill({ json: STATIONS });
    if (u.includes('photon.komoot.io')) return route.fulfill({ json: { features: [{ geometry: { coordinates: [VIA[1], VIA[0]] }, properties: { name: 'Zaragoza' } }] } });
    return route.fulfill({ status: 204, body: '' }); // tuiles, polices…
  });
  await page.goto(base);
  await page.waitForFunction(() => window.L);
  await page.fill('#from', `${FROM[0]},${FROM[1]}`);
  await page.fill('#to', `${TO[0]},${TO[1]}`);
  return { ctx, page, osrmCalls };
}
const coordsOf = u => decodeURIComponent(new URL(u).pathname.split('/driving/')[1]).split(';');

test('le point de passage est inclus dans le trajet, sans recharge, dans le bon ordre', async () => {
  const { ctx, page, osrmCalls } = await openApp();
  await page.fill('#via', 'Zaragoza');
  await page.click('#go');
  await page.waitForSelector('#result .legs');

  // 1er appel : Salida ; Paso ; Destino
  assert.equal(coordsOf(osrmCalls[0]).length, 3);
  assert.equal(coordsOf(osrmCalls[0])[1], `${VIA[1].toFixed(5)},${VIA[0].toFixed(5)}`);
  // 2e appel : les arrêts et le passage triés d'ouest en est
  const lngs = coordsOf(osrmCalls[1]).map(s => +s.split(',')[0]);
  assert.deepEqual(lngs, [...lngs].sort((a, b) => a - b), 'points dans l\'ordre du trajet');
  assert.ok(lngs.includes(+VIA[1].toFixed(5)), 'le passage fait partie du calcul des étapes');

  // affichage : une seule ligne « Paso por », numérotation continue des Superchargeurs
  assert.equal(await page.locator('li.via').count(), 1);
  assert.match(await page.locator('li.via .t').innerText(), /Paso por Zaragoza/);
  const nums = await page.locator('li.sc .t').allInnerTexts();
  assert.ok(nums.length >= 2);
  nums.forEach((t, i) => assert.ok(t.startsWith(`${i + 1}.`), `arrêt numéroté ${i + 1} : ${t}`));

  // pas de recharge au passage : le % affiché au passage = % d'arrivée de l'étape précédente
  const viaPct = (await page.locator('li.via .m').innerText()).match(/(\d+) %/)[1];
  const prevPill = await page.locator('li.via').evaluate(li => li.previousElementSibling.querySelector('.pill').textContent);
  assert.match(prevPill, new RegExp(`llegada ${viaPct} %`));

  // lien Google Maps : le passage est dans les waypoints
  const gm = await page.locator('.nav a').getAttribute('href');
  assert.ok(decodeURIComponent(gm).includes(`${VIA[0]},${VIA[1]}`));

  // mémorisé pour la prochaine ouverture
  const last = await page.evaluate(() => JSON.parse(localStorage.getItem('sc.last')));
  assert.equal(last.via.label, 'Zaragoza');
  await page.reload();
  assert.equal(await page.inputValue('#via'), 'Zaragoza');
  await ctx.close();
});

test('sans point de passage, le trajet reste direct', async () => {
  const { ctx, page, osrmCalls } = await openApp();
  await page.fill('#via', 'Zaragoza');
  await page.click('#clearVia');
  assert.equal(await page.inputValue('#via'), '');
  await page.click('#go');
  await page.waitForSelector('#result .legs');
  assert.equal(coordsOf(osrmCalls[0]).length, 2);
  assert.equal(await page.locator('li.via').count(), 0);
  assert.ok(await page.locator('li.sc').count() >= 2);
  await ctx.close();
});
