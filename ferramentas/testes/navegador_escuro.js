/* Usa a página "No escuro" (demo/escuro) como uma pessoa usaria, no Chromium, sem iPhone, placa nem internet.
 * O desenho automático fica desligado: o teste avança o tempo na mão, para dar sempre o mesmo resultado, e só
 * desenha o último quadro de cada trecho, porque aqui não há placa de vídeo.
 *   node ferramentas/testes/navegador_escuro.js [celular] [gravacao.zip]
 */
const path = require('path'), { chromium } = require('playwright');
const PAGINA = 'file://' + path.resolve(__dirname, '..', '..', 'demo', 'escuro', 'index.html'), celular = process.argv.includes('celular'), zip = process.argv.find((a) => a.endsWith('.zip'));
const falhas = [], quer = (ok, o) => { if (!ok) falhas.push(o); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: celular ? { width: 360, height: 640 } : { width: 900, height: 600 }, hasTouch: celular, isMobile: celular, reducedMotion: 'reduce' }), p = await c.newPage();
  p.on('pageerror', (e) => falhas.push('erro na página: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') falhas.push('console: ' + m.text()); }); p.on('request', (r) => { if (!/^(file|blob|data):/.test(r.url())) falhas.push('pediu internet: ' + r.url()); });
  p.setDefaultTimeout(8000);
  await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  const pronto = async () => { for (let i = 0; i < 150; i++) { if (await p.evaluate(() => !!(window.Escuro && Escuro.app))) return; await new Promise((r) => setTimeout(r, 200)); } throw new Error('a página não abriu'); };
  const anda = (s) => p.evaluate((s) => { const D = Escuro.app.D, n = Math.round(s * 20), q = D.quadro; D.quadro = () => { }; for (let i = 1; i < n; i++) Escuro.app.passo(.05); D.quadro = q; Escuro.app.passo(.05); }, s), txt = (s) => p.textContent(s), toca = (s) => celular ? p.tap(s) : p.click(s), soma = () => p.evaluate(() => Escuro.app.L.vol.reduce((a, v) => a + v, 0));
  await p.goto(PAGINA); await pronto(); await anda(1);
  quer(await p.evaluate(() => Escuro.app.D.erro()) === 0, 'erro do WebGL'); quer(/inventadas/.test(await txt('#selo')), 'a tela não avisa que é simulação'); quer(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sobra para o lado');
  const mal = await p.evaluate(() => [...document.querySelectorAll('button,.botao')].filter((e) => e.offsetParent && (e.offsetHeight < 43 || e.scrollWidth > e.clientWidth + 1)).map((e) => e.textContent)); quer(!mal.length, 'botão pequeno ou cortado: ' + mal);

  // a tela parada não pode ser toda preta
  const claro = await p.evaluate(() => { Escuro.app.passo(.001); const g = Escuro.app.D.gl, w = g.drawingBufferWidth, h = g.drawingBufferHeight, d = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, d); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 60) n++; return n / (w * h); }); quer(claro > .06, 'a tela está preta demais: ' + claro.toFixed(3));

  // tocar no chão: a pessoa vai até lá
  await toca('[data-vista=cima]'); await anda(2); const alvo = await p.evaluate(() => { const A = Escuro.app, M = A.N.mapa, P = A.P; let m = null, k = 0; for (let i = 0; i < M.livre.length; i++) if (M.livre[i]) { const x = M.x0 + (i % M.nx + .5) * M.cel, z = M.z0 + ((i / M.nx | 0) + .5) * M.cel, d = Math.hypot(x - P.x, z - P.z); if (d > k) { k = d; m = [x, z]; } } const c = document.getElementById('cena'), f = Math.tan(A.cam.fov / 2), a = c.clientWidth / c.clientHeight, D = A.cam.dist, cy = Math.cos(A.cam.yaw), sy = Math.sin(A.cam.yaw), dx = m[0] - A.cam.x, dz = m[1] - A.cam.z; return { m, px: [(cy * dx - sy * dz) / D / f / a, -(sy * dx + cy * dz) / D / f].map((v, i) => i ? (1 - v) / 2 * c.clientHeight : (v + 1) / 2 * c.clientWidth) }; });
  if (celular) await p.touchscreen.tap(...alvo.px); else await p.mouse.click(...alvo.px); await p.evaluate(() => { let i = 0; const P = Escuro.app.P; while (P.rota && P.rota.length && i++ < 2000) P.passo(.05); }); const d = await p.evaluate((m) => Math.hypot(Escuro.app.P.x - m[0], Escuro.app.P.z - m[1]), alvo.m); quer(d < .6, 'tocou no chão e a pessoa parou a ' + d.toFixed(2) + ' m');

  // congelar: some da tela; descongelar: volta
  await toca('#congela'); await anda(7); quer(/Sumiu/.test(await txt('#estado')), 'congelou e a tela diz: ' + await txt('#estado')); quer(await p.evaluate(() => Escuro.app.v.pres < .1), 'congelou e o corpo continua'); await toca('#congela'); let viu = false; for (let i = 0; i < 12 && !viu; i++) { await anda(1); viu = /Andando/.test(await txt('#estado')); } quer(viu, 'descongelou e ninguém voltou a andar');

  // voltar no tempo: a posição tem de ser a que estava anotada, e o botão traz de volta
  const tl = await p.locator('#tempo').boundingBox(); await p.mouse.move(tl.x + tl.width * .5, tl.y + 20); await p.mouse.down(); await p.mouse.up(); await anda(.6); quer(/^Há \d/.test(await txt('#hora')), 'a hora não mudou: ' + await txt('#hora')); quer(await p.isVisible('#vivo'), 'faltou o botão de voltar para agora'); quer(await p.evaluate(() => { const s = Escuro.app.estado(); return s.olhar > 0 && Escuro.app.P.t - s.olhar > 60; }), 'não voltou no tempo'); await toca('#vivo'); await anda(.6); quer(await txt('#hora') === 'Agora', 'não voltou para agora');

  // laser: acende pontos onde passa
  await toca('[data-vista=casa]'); await toca('#congela'); await anda(9); const antes = await soma(); await toca('#laser'); const w = celular ? 180 : 450, h = celular ? 230 : 260; await p.mouse.move(w, h); await p.mouse.down(); for (let i = 0; i < 5; i++) { await p.mouse.move(w + i * 9, h + i * 6); await anda(.2); } await p.mouse.up(); quer(await soma() > antes + 40, 'o laser não acendeu nada'); await toca('#laser'); await toca('#congela');

  // ajustes ficam guardados
  await toca('#ajustar'); await anda(.1); await new Promise((r) => setTimeout(r, 300)); const foto = (await p.screenshot()).toString('base64');
  quer(await p.evaluate(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; for (let k = 3; k < d.length; k += 4) if (d[k] < 255) return false; return true; }, foto), 'os Ajustes abriram um buraco no desenho');
  await p.fill('#amb', '70'); await anda(.2); if (celular) await toca('#ajustes .fecha'); await p.reload(); await pronto(); quer(await p.inputValue('#amb') === '70', 'o ajuste de luz não ficou guardado');
  if (!celular) { await p.focus('#cena'); await p.keyboard.press('Space'); quer(await p.evaluate(() => Escuro.app.P.congelado), 'a barra de espaço não congela'); }

  if (zip) {   // abrir uma gravação, fechar a página, abrir de novo e apagar
    await toca('#meu'); await p.setInputFiles('#arq', zip); for (let i = 0; i < 150 && await p.isVisible('#scan'); i++) await new Promise((r) => setTimeout(r, 200)); quer(!await p.isVisible('#scan'), 'não abriu a gravação: ' + await txt('#scanMsg')); quer(/seu scan/.test(await txt('#selo')), 'o aviso não mudou'); const chao = await p.evaluate(() => Escuro.app.N.mapa.area); quer(chao > 5 && chao < 16, 'chão do scan com ' + chao.toFixed(1) + ' m2'); await anda(8); quer(await p.evaluate(() => { const P = Escuro.app.P, x = P.x, z = P.z; let d = 0; for (let i = 0; i < 400; i++) { P.passo(.05); d = Math.max(d, Math.hypot(P.x - x, P.z - z)); } return d > 1; }), 'a pessoa não anda no scan'); await new Promise((r) => setTimeout(r, 1200)); await p.reload(); await pronto(); quer(await p.evaluate(() => !Escuro.app.N.exemplo), 'o scan não ficou guardado');
    await p.evaluate(() => document.getElementById('esquecer').click()); for (let i = 0; i < 60 && !await p.evaluate(() => Escuro.app.N.exemplo); i++) await new Promise((r) => setTimeout(r, 200)); await p.reload(); await pronto(); quer(await p.evaluate(() => Escuro.app.N.exemplo), 'apagou e o scan voltou');
    await toca('#meu'); await p.setInputFiles('#arq', { name: 'foto.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('nada') }); await new Promise((r) => setTimeout(r, 600)); quer(await p.isVisible('#scan') && (await txt('#scanMsg')).length > 20, 'arquivo errado sem explicação');
  }
  console.log(JSON.stringify({ celular, claro: +claro.toFixed(3), falhas })); await b.close(); process.exit(falhas.length ? 1 : 0);
})().catch((e) => { console.log(JSON.stringify({ falhas: [...falhas, 'parou: ' + e.message] })); process.exit(1); });
