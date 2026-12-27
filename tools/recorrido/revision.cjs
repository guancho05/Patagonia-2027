// Revisión automática de todas las pantallas: desborde horizontal, textos cortados, áreas táctiles de menos de 44 px, imágenes rotas o sin alt, «undefined» y errores.
// node tools/recorrido/revision.cjs 390x844 plan|destinos|mapa|links   (con «links» solo escribe la lista de links externos)
const { chromium } = require('playwright'); (async () => {
  const [W, H] = (process.argv[2] || '390x844').split('x').map(Number), parte = process.argv[3] || 'plan', va = x => parte === x || parte === 'links', tac = W < 1000, links = new Map(); let mal = 0;
  const b = await chromium.launch({ args: parte === 'destinos' || parte === 'links' ? ['--disable-3d-apis'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: W, height: H }, isMobile: tac, hasTouch: tac }); await c.route(/google\.com/, r => r.abort());
  const p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && !/net::|WebGL/.test(m.text()) && err.push(m.text())); p.on('response', r => r.status() >= 400 && err.push(r.status() + ' ' + r.url()));
  const ver = async n => { const r = await p.evaluate(tac => {
    const m = [], vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden]') && r.right > 0 && r.left < innerWidth }, nom = e => (e.tagName + '.' + (e.className.baseVal ?? e.className) + ' «' + (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 34) + '»');
    if (document.documentElement.scrollWidth > innerWidth) m.push('desborde de página');
    for (const e of document.querySelectorAll('.rollo,.secc,.fr2,.destinos')) if (vis(e) && e.scrollWidth > e.clientWidth + 1) m.push('desborde ' + nom(e));
    for (const e of document.querySelectorAll('h2,h3,button,a,dt,dd,td,.cha,.contador')) if (vis(e) && e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).display !== 'inline') m.push('texto cortado ' + nom(e) + ` ${e.scrollWidth}>${e.clientWidth}`);
    for (const e of document.querySelectorAll('button,a[href],summary,input')) { if (!vis(e) || e.closest('.cre,p,dd,.oculto') || e.classList.contains('oculto')) continue; const r = e.getBoundingClientRect(); if (!tac) break; if (r.height < 43.5 || r.width < 43.5) m.push(`táctil ${r.width.toFixed()}x${r.height.toFixed()} ` + nom(e)) }
    for (const e of document.images) { if (!e.hasAttribute('alt')) m.push('sin alt ' + e.src); if (e.complete && !e.naturalWidth && e.src) m.push('imagen rota ' + e.src) }
    for (const e of document.querySelectorAll('button,a[href]')) if (vis(e) && !(e.textContent.trim() || e.getAttribute('aria-label') || e.querySelector('img[alt]:not([alt=""])'))) m.push('sin nombre ' + e.outerHTML.slice(0, 80));
    if (/undefined|NaN|\[object|todavía no está/.test(document.body.innerText)) m.push('texto raro');
    return [[...new Set(m)], [...document.querySelectorAll('a[href^=http],[data-src^=http]')].map(a => a.href || a.dataset.src)] }, tac);
    r[1].forEach(l => links.set(l, n)); mal += r[0].length; if (!links.solo) console.log(r[0].length ? '✗' : '✓', n, r[0].join(' | ')) };
  links.solo = process.argv[3] === 'links';
  const ir = async (h, w) => { await p.goto('about:blank'); await p.goto('http://localhost:8123/index.html?nosw&dpr=.1#' + h); await p.waitForFunction(w, null, { timeout: 40000 }); await p.waitForTimeout(700) };
  if (parte === 'mapa') { await p.goto('http://localhost:8123/index.html?nosw&dpr=.1'); await p.waitForTimeout(1500); await ver('inicio') }
  if (va('plan')) for (const s of ['dias', 'plano', 'casas', 'autos', 'gastos', 'pesca']) { await ir(s, "document.querySelector('.secc.viva h2')"); await ver(s); if (s === 'dias') for (let i = 1; i < 15; i++) { await p.evaluate(i => document.querySelector(`.tira2 [data-i="${i}"]`).click(), i); await p.waitForTimeout(60); await ver('día ' + (i + 1)) } }
  if (va('destinos')) for (const k of ['buenos-aires', 'san-martin', 'lago-falkner', 'villa-traful', 'la-angostura', 'refugio-frey', 'bariloche']) { await ir(k, "window.listo&&VIAJE_UI.pantalla==='destino'"); await ver(k); await p.evaluate(() => { const r = VIAJE_UI.destino.rollo; r.scrollTop = r.scrollHeight }); await p.waitForTimeout(500); await ver(k + ' (final)') }
  if (parte === 'mapa') { await ir('mapa', "window.listo&&VIAJE_UI.pantalla==='mapa'&&window.M"); await ver('mapa'); await p.evaluate(() => document.querySelector('.barra .contador').click()); await p.waitForTimeout(700); await ver('lista de destinos');
  await ir('pampa-linda', "document.querySelector('.ficha.ab')"); await ver('ficha') }
  console.log(err.length ? '✗ errores ' + [...new Set(err)].join(' | ') : '✓ consola sin errores'); if (links.solo) for (const [l, n] of links) console.log(n + '\t' + l); else console.log(mal ? `✗ ${mal} defectos` : `✓ ${W}x${H} limpio`); await b.close()
})();
