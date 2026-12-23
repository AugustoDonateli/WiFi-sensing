/* Usa a tela das placas (demo/escuro/fios.html) no Chromium com uma placa de mentira na USB. As linhas vêm de
 * grupo_simulado.c, que roda o código de verdade do firmware. Nenhuma placa real entra aqui.
 *   node navegador_fios.js LINHAS_DA_USB.txt [pasta para fotos]
 */
'use strict';
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const PAGINA = 'file://' + path.resolve(__dirname, '..', '..', 'demo', 'escuro', 'fios.html'), FOTOS = process.argv[3];
const linhas = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter((l) => /^\d+ 1 /.test(l)).map((l) => { const m = /^(\d+) 1 (.*)$/.exec(l); return [+m[1], m[2]]; });
const F = require('../../demo/escuro/fios.js'), falhas = [], ok = (c, t) => { if (!c) falhas.push(t); };

function portaFalsa() {
  let controle = null; const escritos = []; window.placaFalsa = { escritos, manda: (s) => controle && controle.enqueue(new TextEncoder().encode(s)), cai: () => controle.error(new DOMException('perdeu', 'NetworkError')) };
  const porta = { readable: null, writable: null, async open(o) { window.placaFalsa.abriu = o; porta.readable = new ReadableStream({ start(c) { controle = c; }, cancel() { controle = null; } }); porta.writable = new WritableStream({ write(b) { escritos.push(new TextDecoder().decode(b).trim()); } }); }, async setSignals() {}, async close() { porta.fechou = true; } };
  Object.defineProperty(navigator, 'serial', { value: { requestPort: async () => porta }, configurable: true });
}
(async () => {
  const b = await chromium.launch(), erros = [];
  const abre = async (l, a, comPlaca = true) => { const p = await b.newPage({ viewport: { width: l, height: a }, deviceScaleFactor: FOTOS ? 2 : 1, acceptDownloads: true }); p.setDefaultTimeout(9000); p.on('pageerror', (e) => erros.push(String(e))); p.on('console', (m) => m.type() === 'error' && erros.push(m.text())); if (comPlaca) await p.addInitScript(portaFalsa); await p.goto(PAGINA); return p; };
  const frase = (p) => p.textContent('#frase'), foto = async (p, n) => { if (FOTOS) await p.screenshot({ path: path.join(FOTOS, `fios-${n}.png`) }); };
  const espera = async (p, re, id = '#frase', t = 9000) => { try { await p.waitForFunction(([i, r]) => new RegExp(r).test(document.querySelector(i).textContent), [id, re.source], { timeout: t }); return true; } catch (e) { falhas.push(`esperava ${re} em ${id}, veio: ${await p.textContent(id)}`); return false; } };
  const ate = (p, de, a) => p.evaluate((t) => window.placaFalsa.manda(t), linhas.filter(([t]) => t >= de && t < a).map((x) => x[1]).join('\n') + '\n');

  const uso = async () => {
    const p = await abre(1280, 800); ok(/Ligue uma placa/.test(await frase(p)), 'frase do começo'); await foto(p, 'inicio');
    await p.click('#ligar'); await ate(p, 0, 1); await p.evaluate((l) => window.placaFalsa.manda(l), F.fechar('WG_ESPERA,3,11,0,0,a001') + '\n'); await p.waitForFunction(() => window.placaFalsa.escritos.includes('base'));
    ok((await p.evaluate(() => window.placaFalsa.abriu.baudRate)) === 921600, 'velocidade');
    await ate(p, 0, 20000); await espera(p, /Os 10 fios estão chegando bem/); ok(await p.locator('#placas li').count() === 5 && await p.locator('#fios li').count() === 10, 'listas');
    await foto(p, 'ligada'); await p.click('#placas li:nth-child(3) button'); await p.waitForFunction(() => window.placaFalsa.escritos.includes('piscar 3'));
    await p.click('#gravar'); await p.click('#provar'); await ate(p, 20000, 300000); await espera(p, /Faltam 5:/, '#provaT'); await foto(p, 'prova');
    await ate(p, 300000, 1e9); await espera(p, /^Passou\. O pior momento/, '#provaT', 20000); await foto(p, 'passou');
    const r = await p.evaluate(() => window.FiosTela.resultado()); ok(/passou \(10 min, canal 11/.test(r) && r.split('\n').length === 2 + 10 + 5 + 1, 'resultado: ' + r);
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#gravar')]), t = fs.readFileSync(await d.path(), 'utf8').trim().split('\n'); ok(/^fios-\d{8}-\d{4}\.txt$/.test(d.suggestedFilename()) && t.length > 100000 && F.ler(t[500].replace(/^\d+ /, '')), `gravação: ${t.length} linhas`);
    await p.click('#parar'); await p.click('#canal'); await p.waitForFunction(() => window.placaFalsa.escritos.includes('varrer'));
    await p.evaluate((l) => window.placaFalsa.manda(l), [...Array(13)].map((_, i) => F.fechar(`WG_VARREDURA,${i + 1},${90 - i * 3},${i > 7 ? 60 : 9},${i > 7 ? 130 : 8 + i * 5}`)).concat(F.fechar('WG_VARREDURA,fim,1')).join('\n') + '\n');
    await espera(p, /O canal 1 está mais livre que o 11/, '#canaisT'); await foto(p, 'canais'); await p.click('#mudar'); await p.waitForFunction(() => window.placaFalsa.escritos.includes('canal 1')); await p.evaluate((l) => window.placaFalsa.manda(l), F.fechar('WG_CANAL,1') + '\n'); await espera(p, /foram para o canal 1/, '#aviso');
    await p.evaluate(() => window.placaFalsa.cai()); await espera(p, /desligada do notebook/, '#aviso'); await espera(p, /Ligue uma placa/); await p.close();
  };
  const recados = async () => {
    const p = await abre(1000, 700); await p.click('#ligar'); await espera(p, /não respondeu/, '#frase', 8000); await p.evaluate(() => window.placaFalsa.manda('CSI_DATA,1,1a:00\nWS_STAT,1,2\n')); await espera(p, /programa antigo/);
    await p.evaluate((l) => window.placaFalsa.manda(l), [F.fechar('WG_BASE,1000,3,11,20,1,1,0,0,0,-95'), F.fechar('WG_PLACA,1,a001,20,0,9,1,0'), F.fechar('WG_AVISO,versao,4')].join('\n') + '\n'); await espera(p, /Só a placa do cabo apareceu/); await espera(p, /outra versão/, '#aviso'); await p.click('#desligar'); await espera(p, /Ligue uma placa/); await p.close();
    const s = await abre(1000, 700, false); await s.evaluate(() => 0); ok((await s.evaluate(() => 'serial' in navigator)) || /Chrome ou no Edge/.test(await frase(s)), 'sem USB no navegador'); await s.close();
  };
  const exemplo = async (nome, l, a) => {
    const p = await abre(l, a); await p.click('#exemplo'); await espera(p, /treme quando alguém passa/); await espera(p, /Simulação/, '#selo'); await p.waitForTimeout(2500); await foto(p, `exemplo-${nome}`);
    const r = await p.evaluate(() => { const g = window.FiosTela.g, m = g.lista().map((f) => f.mexe); return { fios: m.length, max: Math.max(...m), min: Math.min(...m), sobra: document.documentElement.scrollWidth - innerWidth, baixos: [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.offsetHeight < 44).length, prova: !document.getElementById('provar').hidden }; });
    ok(r.fios === 10 && r.sobra <= 0 && !r.baixos && !r.prova, `${nome}: ${JSON.stringify(r)}`); ok(r.max > 1 && r.min < .8, `${nome}, movimento: ${JSON.stringify(r)}`);
    if (FOTOS) await p.screenshot({ path: path.join(FOTOS, `fios-inteira-${nome}.png`), fullPage: true });
    await p.click('#exemplo'); await espera(p, /Ligue uma placa/); await p.close();
  };
  await Promise.all([uso(), recados(), exemplo('computador', 1280, 800), exemplo('celular', 390, 844)].map((x) => x.catch((e) => falhas.push(String(e).slice(0, 400)))));
  await b.close(); for (const e of erros) falhas.push('erro na página: ' + e); console.log(JSON.stringify({ falhas })); process.exitCode = falhas.length ? 1 : 0;
})();
