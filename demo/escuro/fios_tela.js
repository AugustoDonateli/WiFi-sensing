/* A tela das placas: liga a placa do cabo pela USB (Chrome ou Edge, no computador), desenha os fios e faz a
 * prova de 10 minutos. As contas ficam em fios.js. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id), F = window.Fios, g = new F.Grupo();
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  let porta = null, leitor = null, fecha = null, exemplo = null, prova = null, gravando = null, varredura = null, resto = '', aviso = '', avisoAte = 0, renovou = 0, chegou = 0, abriu = 0, antiga = false, escrita = Promise.resolve();
  const texto = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const avisar = (t, s = 12) => { aviso = t; avisoAte = performance.now() + s * 1000; };
  const AVISOS = {
    versao: 'Tem uma placa com outra versão do programa. Grave o mesmo arquivo em todas.', cheio: 'O grupo já tem 8 placas, que é o máximo.',
    ja_tem_base: 'Outra placa também está ligada num computador. Deixe só uma no cabo.', outra_base: 'Outra placa também está ligada num computador. Deixe só uma no cabo.', canal_invalido: 'Esse canal não existe.',
  };

  /* ---------- A placa do cabo ---------- */
  function mandar(t) {
    if (!porta || !porta.writable) return;
    escrita = escrita.then(async () => { const w = porta && porta.writable && porta.writable.getWriter(); if (!w) return; try { await w.write(new TextEncoder().encode(t + '\n')); } finally { w.releaseLock(); } }).catch(() => {});
  }
  function linha(t) {
    if (!t) return;
    if (gravando) gravando.linhas.push(`${Math.round(performance.now() - gravando.de)} ${t}`);
    if (t.startsWith('CSI_DATA') || t.startsWith('WS_')) antiga = true;
    const m = g.linha(t); if (!m) return; chegou = performance.now();
    if (m.tipo === 'aviso' && AVISOS[m.qual]) avisar(AVISOS[m.qual]);
    if (m.tipo === 'varredura' && varredura) varredura.canais.push(m);
    if (m.tipo === 'varredura-fim' && varredura) { varredura.melhor = m.melhor; canais(); }
    if (m.tipo === 'canal') { avisar(`Todas as placas foram para o canal ${m.canal}.`, 6); fecharCanais(); }
    if (prova && !prova.fim && prova.passo()) terminar();
  }
  // A renovação sai junto com a leitura, e não por relógio: o Chrome atrasa os relógios de uma aba escondida.
  function pedaco(t) {
    resto += t; const l = resto.split('\n'); resto = l.pop().slice(-400); for (const x of l) linha(x.replace(/\r$/, ''));
    if (performance.now() - renovou > 2000) { renovou = performance.now(); mandar('base'); }
  }
  async function ligar() {
    let p; try { p = await navigator.serial.requestPort(); } catch (e) { return; }
    try { await p.open({ baudRate: 921600, bufferSize: 1 << 20 }); } catch (e) { avisar('Não consegui abrir a placa. Feche a página de gravação e as outras telas que usam a USB.', 20); return; }
    pararExemplo(); g.zerar(); porta = p; resto = ''; antiga = false; chegou = 0; renovou = -1e9; abriu = performance.now(); aviso = '';
    fecha = (async () => {
      const dec = new TextDecoder();
      while (porta === p && p.readable) {
        leitor = p.readable.getReader();
        try { for (;;) { const { value, done } = await leitor.read(); if (done) break; pedaco(dec.decode(value, { stream: true })); } } catch (e) { if (e && e.name === 'NetworkError') break; } finally { leitor.releaseLock(); leitor = null; }
      }
      if (porta === p) { porta = null; if (prova && !prova.fim) { prova = null; avisar('O cabo soltou no meio da prova. Ligue de novo e recomece.', 30); } else avisar('A placa foi desligada do notebook.', 20); }
      try { await p.close(); } catch (e) { /* ja fechou */ }
    })();
  }
  async function desligar() { const p = porta; porta = null; prova = null; fecharCanais(); if (gravando) gravar(); if (p && leitor) { try { await leitor.cancel(); } catch (e) { /* ja parou */ } } await fecha; g.zerar(); }

  /* ---------- Exemplo: placas inventadas, com uma pessoa andando entre elas ---------- */
  function comecarExemplo() {
    g.zerar(); aviso = ''; const n = 5, forma = {}, p = { x: .3, y: 0 }; let r = 0, vai = { x: -.4, y: .3 };
    const lugar = (i) => lugarDe(i, n);
    for (let a = 1; a <= n; a++) for (let b = 1; b <= n; b++) forma[`${a},${b}`] = Float32Array.from({ length: F.SUB }, (_, k) => 24 + 9 * Math.sin(k * .17 + a * b) + 5 * Math.sin(k * .41 + a + b));
    const passo = () => {
      r++; const d = Math.hypot(vai.x - p.x, vai.y - p.y); if (d < .03) { const t = Math.random() * 6.28, q = .75 * Math.sqrt(Math.random()); vai = { x: Math.cos(t) * q, y: Math.sin(t) * q }; } else { p.x += (vai.x - p.x) / d * .016; p.y += (vai.y - p.y) / d * .016; }
      for (let a = 1; a <= n; a++) for (let b = 1; b <= n; b++) {
        if (a === b || Math.random() < .03) continue; const A = lugar(a), B = lugar(b), sobra = Math.hypot(p.x - A.x, p.y - A.y) + Math.hypot(p.x - B.x, p.y - B.y) - Math.hypot(A.x - B.x, A.y - B.y), f = .3 * Math.exp(-sobra / .09);
        g.linha(F.escreverFio(r, a, b, -44 - (a + b) % 5, forma[`${a},${b}`].map((v, k) => Math.max(1, v * (1 + f * Math.sin(r * 1.1 + k * .3 + a) + .02 * (Math.random() - .5))))));
      }
      if (r % 20 === 1) { g.linha(F.fechar(`WG_BASE,${r * 50},3,11,${r},1,${n},0,0,0,-95`)); for (let i = 1; i <= n; i++) g.linha(F.fechar(`WG_PLACA,${i},ex0${i},20,0,${60 + (r / 20 | 0)},1,0`)); }
    };
    for (let i = 0; i < 160; i++) passo(); exemplo = { passo, relogio: setInterval(passo, 50), p };
  }
  function pararExemplo() { if (exemplo) { clearInterval(exemplo.relogio); exemplo = null; g.zerar(); } }

  /* ---------- Prova, gravação e canais ---------- */
  function provar() { prova = new F.Prova(g, 10); $('prova').hidden = false; $('copiar').hidden = true; texto($('parar'), 'Parar'); $('prova').scrollIntoView({ block: 'nearest' }); }
  function terminar() {
    const f = prova.fim; $('copiar').hidden = f.porque !== 'terminou'; texto($('parar'), 'Fechar'); $('provaP').value = 1;
    if (f.porque === 'reiniciou') return texto($('provaT'), 'A placa do cabo reiniciou no meio da prova. Recomece.');
    const pior = f.fios.reduce((a, b) => (b.pior < a.pior ? b : a)), falhou = f.fios.filter((x) => x.pior < F.PRECISA);
    texto($('provaT'), f.passou ? `Passou. O pior momento foi no fio ${pior.nome.replace('-', ' e ')}, com ${virgula(pior.pior)} por segundo.` : `Não passou. ${falhou.length === 1 ? 'O fio' : 'Os fios'} ${falhou.map((x) => x.nome.replace('-', ' e ')).join(', ')} ${falhou.length === 1 ? 'ficou' : 'ficaram'} abaixo de 15 por segundo em algum momento.`);
  }
  const virgula = (v) => v.toFixed(1).replace('.', ',');
  function resultado() {
    const f = prova.fim; return [`Prova dos fios: ${f.passou ? 'passou' : 'não passou'} (${f.minutos} min, canal ${g.base ? g.base.canal : '?'}, ruído ${g.base ? g.base.ruido : '?'} dBm)`, 'fio | média/s | pior trecho de 10 s | trechos abaixo de 15 | sinal',
      ...f.fios.map((x) => `${x.nome} | ${virgula(x.media)} | ${virgula(x.pior)} | ${x.ruins} | ${g.fios.has(x.nome) ? Math.round(g.fios.get(x.nome).rssi) : '?'} dBm`),
      ...[...g.placas.values()].map((p) => `placa ${p.num}: ligada há ${p.ligada} s, reinício ${p.reinicio}, escuta tudo ${p.escutaTudo}`), `linhas estragadas: ${g.ruins}, fila cheia: ${g.base ? g.base.filaCheia : '?'}, USB cheia: ${g.base ? g.base.usbCheia : '?'}`].join('\n');
  }
  async function copiar() { try { await navigator.clipboard.writeText(resultado()); texto($('copiar'), 'Copiado'); } catch (e) { baixar('prova-dos-fios.txt', resultado()); } setTimeout(() => texto($('copiar'), 'Copiar o resultado'), 2500); }
  function baixar(nome, t) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain' })); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  function gravar() {
    if (!gravando) { gravando = { de: performance.now(), linhas: [] }; return; }
    const d = new Date(), z = (n) => String(n).padStart(2, '0'); baixar(`fios-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.txt`, gravando.linhas.join('\n') + '\n'); gravando = null;
  }
  function procurar() { varredura = { canais: [], melhor: null, de: performance.now() }; $('canais').hidden = false; $('mudar').hidden = true; $('barras').replaceChildren(); texto($('canaisT'), 'Escutando cada canal. As placas ficam uns 2 segundos sem falar.'); mandar('varrer'); }
  function canais() {
    const v = varredura, meu = g.base ? g.base.canal : 0, o = (c) => (v.canais.find((x) => x.canal === c) || { nota: 0 }).nota, alto = Math.max(20, ...v.canais.map((x) => x.nota));
    $('barras').replaceChildren(...v.canais.map((x) => { const d = document.createElement('div'), i = document.createElement('i'); i.style.height = `${x.nota / alto * 84}%`; d.className = x.canal === v.melhor ? 'melhor' : ''; d.append(i, String(x.canal)); return d; }));
    const muda = v.melhor !== meu; $('mudar').hidden = !muda; texto($('mudar'), `Mudar para o ${v.melhor}`);
    texto($('canaisT'), muda ? `O canal ${v.melhor} está mais livre que o ${meu}, que é o de vocês.` : `Vocês já estão no canal mais livre, o ${meu}.`); $('barras').title = `Ocupação do canal ${meu}: ${o(meu)}`;
  }
  function fecharCanais() { varredura = null; $('canais').hidden = true; }

  /* ---------- O desenho: um fio é uma corda, que treme quando alguém passa por ela ---------- */
  function lugarDe(i, n) { const a = -Math.PI / 2 + (i - 1) / n * Math.PI * 2 + (n === 2 ? Math.PI / 2 : 0); return { x: Math.cos(a), y: Math.sin(a) }; }
  const tela = $('cordas'), c = tela.getContext('2d');
  function desenhar(t) {
    const L = tela.clientWidth, A = tela.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (tela.width !== Math.round(L * d) || tela.height !== Math.round(A * d)) { tela.width = Math.round(L * d); tela.height = Math.round(A * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, L, A);
    const ids = [...g.placas.keys()].sort((a, b) => a - b), n = Math.max(ids.length, 1), R = Math.min(L, A) / 2 - 34, onde = new Map(ids.map((id, i) => { const p = lugarDe(i + 1, n); return [id, { x: L / 2 + p.x * R, y: A / 2 + p.y * R }]; }));
    if (!ids.length) { c.strokeStyle = 'rgba(236,232,225,.13)'; c.setLineDash([2, 9]); c.beginPath(); c.arc(L / 2, A / 2, R, 0, 7); c.stroke(); c.setLineDash([]); }
    for (const f of g.lista()) {
      const a = onde.get(f.a), b = onde.get(f.b), taxa = f.porSegundo(g.rodada, 2) / 20, m = Math.min(1, f.mexe / 3), dx = b.x - a.x, dy = b.y - a.y, comp = Math.hypot(dx, dy), nx = -dy / comp, ny = dx / comp, onda = calmo.matches ? 0 : m * 15;
      c.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, y = Math.sin(u * Math.PI) * Math.sin(u * 21 + t * .021 + f.a) * onda; c[i ? 'lineTo' : 'moveTo'](a.x + dx * u + nx * y, a.y + dy * u + ny * y); }
      const bom = taxa >= .75; c.setLineDash(taxa < .05 ? [3, 8] : []); c.lineWidth = 1.2 + m * 2.4; c.strokeStyle = bom ? `rgba(255,220,174,${.2 + .1 * taxa + .65 * m})` : taxa < .05 ? 'rgba(236,232,225,.18)' : 'rgba(255,155,133,.7)'; c.stroke();
    }
    c.setLineDash([]); if (exemplo) { const x = L / 2 + exemplo.p.x * R, y = A / 2 + exemplo.p.y * R; c.fillStyle = 'rgba(255,220,174,.95)'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [id, p] of onde) { const viva = g.placas.get(id).ouvidas > 0, base = g.base && g.base.num === id; c.fillStyle = '#050607'; c.beginPath(); c.arc(p.x, p.y, 22, 0, 7); c.fill(); c.strokeStyle = viva ? 'rgba(236,232,225,.75)' : 'rgba(255,155,133,.8)'; c.lineWidth = base ? 2.5 : 1; c.setLineDash(viva ? [] : [3, 4]); c.stroke(); c.setLineDash([]); c.fillStyle = viva ? '#ece8e1' : '#ff9b85'; c.font = "400 24px 'Instrument Serif', Georgia, serif"; c.fillText(String(id), p.x, p.y + 1); }
  }
  let ultimo = 0; (function quadro(t) { if (!calmo.matches || t - ultimo > 500) { desenhar(t); ultimo = t; } requestAnimationFrame(quadro); })(0);

  /* ---------- Os textos, 4 vezes por segundo ---------- */
  const tempo = (s) => (s < 90 ? `${s} s` : `${Math.round(s / 60)} min`);
  function falaDaPlaca(p) {
    if (p.num === (g.base && g.base.num)) return ['no cabo', false];
    if (!p.ouvidas) return ['sumiu: confira o carregador', true];
    if (p.ligada < 120 && p.reinicio === 9) return ['reiniciou por falta de energia: troque o cabo ou o carregador', true];
    if (p.ligada < 120 && p.reinicio >= 4 && p.reinicio <= 7) return ['o programa travou e reiniciou: conte para o Claude', true];
    return [`ligada há ${tempo(p.ligada)}`, false];
  }
  function lista(ul, itens, faz, muda) { while (ul.children.length > itens.length) ul.lastChild.remove(); itens.forEach((x, i) => { let li = ul.children[i]; if (!li || li.dataset.id !== x.id) { const novo = faz(x); novo.dataset.id = x.id; if (li) li.replaceWith(novo); else ul.append(novo); li = novo; } muda(li, x); }); }
  const el = (tag, t = '', cls = '') => { const e = document.createElement(tag); e.textContent = t; if (cls) e.className = cls; return e; };
  function atualizar() {
    const agora = performance.now(), ligada = !!porta, vivo = ligada || !!exemplo, tem = vivo && g.placas.size > 0;
    $('ligar').hidden = vivo; $('exemplo').hidden = ligada; texto($('exemplo'), exemplo ? 'Fechar o exemplo' : 'Ver um exemplo'); $('desligar').hidden = !ligada; $('grupo').hidden = !tem;
    $('provar').hidden = !ligada || !tem || !!prova; $('provar').disabled = g.placas.size < 2; $('canal').hidden = $('gravar').hidden = !ligada || !tem; $('canal').disabled = !!prova && !prova.fim; if (!prova) $('prova').hidden = true;
    $('gravar').setAttribute('aria-pressed', String(!!gravando)); texto($('gravar'), gravando ? `Parar e salvar (${tempo(Math.round((agora - gravando.de) / 1000))})` : 'Gravar');
    texto($('selo'), exemplo ? 'Simulação: as placas e a pessoa são inventadas.' : ligada && g.base ? `canal ${g.base.canal}` : '');
    let f = 'Ligue uma placa no notebook com o cabo e aperte o botão.';
    if (!('serial' in navigator)) { f = 'Para ligar as placas, abra esta página no Chrome ou no Edge, num computador.'; $('ligar').disabled = true; }
    if (exemplo) f = 'Cada fio treme quando alguém passa por ele.';
    if (ligada) {
      const mudo = agora - (chegou || abriu);
      if (!chegou && antiga) f = 'Esta placa está com o programa antigo. Grave o novo, wavesense-grupo-esp32.bin.';
      else if (mudo > 5000) f = chegou ? 'A placa do cabo parou de responder. Aperte o botão EN dela.' : 'A placa não respondeu. Ela já tem o programa novo? Se tiver, aperte o botão EN dela.';
      else f = F.frase(g);
    }
    texto($('frase'), f); texto($('aviso'), agora < avisoAte ? aviso : '');
    if (varredura && varredura.melhor === null && agora - varredura.de > 8000) { avisar('A busca de canal não terminou. Tente de novo.'); fecharCanais(); }
    if (prova && !prova.fim) { const falta = Math.max(0, Math.ceil((prova.de + prova.total * 200 - g.rodada) / 20)); $('provaP').value = 1 - falta / (prova.total * 10); texto($('provaT'), `Faltam ${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, '0')}. Pode andar pelo quarto. Só não desligue as placas.`); }
    if (!tem) return;
    lista($('placas'), [...g.placas.values()].sort((a, b) => a.num - b.num).map((p) => ({ id: String(p.num), p })), ({ p }) => {
      const li = el('li'), d = el('div', `Placa ${p.num}`), b = el('button', 'Piscar'); d.append(el('small')); b.setAttribute('aria-label', `Piscar a luz da placa ${p.num}`); b.onclick = () => { mandar(`piscar ${p.num}`); b.textContent = 'Piscando'; setTimeout(() => { b.textContent = 'Piscar'; }, 6000); }; li.append(el('b', String(p.num)), d, b); return li;
    }, (li, { p }) => { const [t, ruim] = falaDaPlaca(p), s = li.querySelector('small'); texto(s, t); s.className = ruim ? 'ruim' : ''; li.querySelector('button').hidden = !!exemplo; });
    lista($('fios'), g.lista().map((x) => ({ id: x.nome, x })), ({ x }) => { const li = el('li'), b = el('div', '', 'barra'); b.append(el('i')); li.append(el('span', `${x.a} e ${x.b}`), b, el('span')); return li; },
      (li, { x }) => { const v = x.porSegundo(g.rodada); li.className = v < F.PRECISA ? 'ruim' : ''; li.querySelector('i').style.width = `${v * 5}%`; texto(li.lastChild, String(Math.round(v))); });
  }
  setInterval(atualizar, 250);

  $('ligar').onclick = ligar; $('desligar').onclick = desligar; $('exemplo').onclick = () => { if (exemplo) pararExemplo(); else comecarExemplo(); atualizar(); };
  $('provar').onclick = provar; $('parar').onclick = () => { prova = null; $('prova').hidden = true; }; $('copiar').onclick = copiar; $('gravar').onclick = gravar;
  $('canal').onclick = procurar; $('fechaCanais').onclick = fecharCanais; $('mudar').onclick = () => { mandar(`canal ${varredura.melhor}`); texto($('canaisT'), 'Avisando todas as placas. Leva uns 2 segundos.'); $('mudar').hidden = true; };
  window.FiosTela = { g, get prova() { return prova; }, resultado, get gravando() { return gravando; } }; atualizar();
})();
