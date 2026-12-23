/* A tela: junta o lugar, a pessoa, a luz e os botões. */
(function () {
  'use strict';
  const E = window.Escuro, $ = (id) => document.getElementById(id), PI = Math.PI, lim = (x, a, b) => Math.max(a, Math.min(b, x));
  const cena = $('cena'), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, dedo = matchMedia('(pointer: coarse)').matches;
  const aj = { amb: 38, ponto: 100, erro: 55, rastro: true, placas: false, real: false };
  try { Object.assign(aj, JSON.parse(localStorage.getItem('escuro') || '{}')); } catch (e) { }
  const guarda = () => { try { localStorage.setItem('escuro', JSON.stringify(aj)); } catch (e) { } };

  let D, N = null, L = null, P = null, corpo, exemplo = null, frente = 2, intro = 0, corte = 1, parte = 1, escala = 1, mexeu = false, laserOn = false, dicaFoi = false;

  // ---------- memória do que aconteceu (para voltar no tempo) ----------
  const C = 9, HZ = 10, MAX = 36000; let H = new Float32Array(MAX * C), nH = 0, ultimo = 0, olhar = null, vista = null, tvAnt = 0, pessoaV = null;
  function anota() { if (nH >= MAX) { H.copyWithin(0, C * 6000); nH -= 6000; } const o = nH++ * C; H[o] = P.t; H[o + 1] = P.fx; H[o + 2] = P.fz; H[o + 3] = P.rumo; H[o + 4] = P.fase; H[o + 5] = P.pres; H[o + 6] = P.amp; H[o + 7] = P.x; H[o + 8] = P.z; }
  function noTempo(t) {
    if (olhar === null || !nH) return { t: P.t, x: P.fx, z: P.fz, rumo: P.rumo, fase: P.fase, pres: P.pres, amp: P.amp, rx: P.x, rz: P.z };
    let a = 0, b = nH - 1; while (a < b) { const m = (a + b + 1) >> 1; if (H[m * C] <= t) a = m; else b = m - 1; } const i = a * C, j = Math.min(nH - 1, a + 1) * C, u = H[j] > H[i] ? lim((t - H[i]) / (H[j] - H[i]), 0, 1) : 0, f = (k) => H[i + k] + (H[j + k] - H[i + k]) * u;
    return { t, x: f(1), z: f(2), rumo: f(3), fase: f(4), pres: f(5), amp: f(6), rx: f(7), rz: f(8) };
  }
  const forca = (v) => Math.min(1, v.amp * 1.25);
  function refaz(t) {                              // pulou no tempo: reconstrói a luz e o rastro daquele momento
    L.zera(false); L.rastro.fill(0); const o = olhar; if (olhar === null) olhar = t;
    for (let s = t - 2.4; s <= t; s += .2) { L.apaga(.2); const v = noTempo(s); if (s >= 0) L.acende(v.x, v.z, forca(v)); }
    for (let i = 0; i < nH; i++) { const q = i * C; if (H[q] > t) break; if (t - H[q] < 180 && H[q + 6] > .15) L.pisa(H[q + 1], H[q + 2], Math.exp(-(t - H[q]) / 40)); } olhar = o;
  }

  // ---------- câmera ----------
  const cam = { yaw: .62, pitch: .86, dist: 12, x: 0, y: .7, z: 0, fov: .66 }, meta = { ...cam }; let modo = 'casa', lugares = [], lugar = 0;
  const asp = () => cena.clientWidth / Math.max(1, cena.clientHeight);
  function ajusta(m) {
    const w = N.max[0] - N.min[0], d = N.max[2] - N.min[2], a = asp(), alto = $('painel').offsetHeight / cena.clientHeight; modo = m;
    if (m === 'dentro') { const p = lugares[lugar % Math.max(1, lugares.length)] || { x: 0, z: 0, yaw: 0 }; Object.assign(meta, { x: p.x, y: 1.5, z: p.z, dist: .01, fov: a < 1 ? 1.45 : 1.18, yaw: perto(p.yaw, meta.yaw), pitch: .12 }); corte = 0; }
    else {
      const fov = .66, deitado = a < 1 ? w > d : w < d, topo = 1 - 2 * (a < 1 ? 78 : 44) / cena.clientHeight, base = -1 + 2 * (alto + ($('fala').offsetHeight + 34) / cena.clientHeight); corte = 1;
      if (m === 'cima') { Object.assign(meta, { x: 0, y: 0, z: 0, fov, pitch: 1.5607, yaw: perto(deitado ? PI / 2 : 0, meta.yaw), dist: 10 }); enquadra(meta, a, topo, base, .95); }
      else { const R = Math.hypot(w, d) / 2; Object.assign(meta, { x: 0, y: .6, z: 0, fov, pitch: a < 1 ? 1.0 : .82, yaw: perto(a < 1 ? PI / 2 - .42 : .5, meta.yaw), dist: R * 3 }); enquadra(meta, a, topo, a < 1 ? base : -1 + 2 * alto + .06, a < 1 ? .97 : .92); }
    }
    for (const b of document.querySelectorAll('[data-vista]')) b.setAttribute('aria-pressed', b.dataset.vista === m);
  }
  function enquadra(c, a, topo, base, lado) {      // chega a câmera até a casa inteira caber entre o título e os botões
    const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), f = [-sy * cp, -sp, -cy * cp], u = [-sy * sp, cp, -cy * sp], r = [cy, 0, -sy], t = Math.tan(c.fov / 2), D = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    for (let k = 0; k < 14; k++) {
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let i = 0; i < 8; i++) { const p = [(i & 1 ? N.max : N.min)[0] - c.x, (i & 2 ? N.alt : 0) - c.y, (i & 4 ? N.max : N.min)[2] - c.z], w = Math.max(.1, D(p, f) + c.dist), x = D(p, r) / w / t / a, y = D(p, u) / w / t; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      c.dist *= Math.max((x1 - x0) / (2 * lado), (y1 - y0) / (topo - base)); const dx = (x0 + x1) / 2 * c.dist * t * a, dy = ((y0 + y1) / 2 - (topo + base) / 2) * c.dist * t; for (const [q, i] of [['x', 0], ['y', 1], ['z', 2]]) c[q] += r[i] * dx + u[i] * dy;
    }
  }
  const perto = (a, ref) => a + 2 * PI * Math.round((ref - a) / (2 * PI));
  function achaLugares() {                         // para "por dentro": os pontos de onde se vê mais longe, um em cada parte da casa
    const M = N.mapa, q = [], K = 32, val = (x, z) => { const X = Math.floor((x - M.x0) / M.cel), Z = Math.floor((z - M.z0) / M.cel); return X < 0 || Z < 0 || X >= M.nx || Z >= M.nz || M.sombra[X + Z * M.nx]; };
    for (let i = 0, c = 0; i < M.livre.length; i++) if (M.livre[i] && c++ % 4 === 0) {
      const x = M.x0 + (i % M.nx + .5) * M.cel, z = M.z0 + (((i / M.nx) | 0) + .5) * M.cel, d = []; for (let k = 0; k < K; k++) { const a = k / K * 2 * PI; let t = .1; while (t < 7 && !val(x - Math.sin(a) * t, z - Math.cos(a) * t)) t += .1; d.push(t); } if (Math.min(...d) < .35) continue;
      let m = 0, y = 0; for (let k = 0; k < K; k++) { let s = 0; for (let e = -3; e <= 3; e++) s += Math.min(5, d[(k + e + K) % K]) * (4 - Math.abs(e)); if (s > m) { m = s; y = k / K * 2 * PI; } } q.push({ x, z, yaw: y, m });
    } q.sort((a, b) => b.m - a.m); lugares = []; for (const p of q) { if (lugares.length >= 4) break; if (lugares.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 2.2)) lugares.push(p); }
  }
  function camera(dt) {
    if (!mexeu && !calmo && modo === 'casa') meta.yaw += dt * .05; const k = calmo ? 1 : 1 - Math.exp(-dt * 6.5); for (const c in cam) cam[c] += (meta[c] - cam[c]) * k;
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), f = [-sy * cp, -sp, -cy * cp], cima = [-sy * sp, cp, -cy * sp], t = [cam.x, cam.y, cam.z]; return E.camera(t.map((v, i) => v - f[i] * cam.dist), f, cima, cam.fov, asp());
  }

  // ---------- linhas: laser, placas, caminho do iPhone ----------
  const lin = new Float32Array(4096 * 7), marc = new Float32Array(64 * 7); let nl = 0, nm = 0; const feixes = [];
  const risca = (a, b, c, fa, fb) => { if (nl > 4000) return; lin.set([a[0], a[1], a[2], c[0], c[1], c[2], fa, b[0], b[1], b[2], c[0], c[1], c[2], fb], nl * 7); nl += 2; };
  const marca = (p, c, f) => { if (nm < 60) marc.set([p[0], p[1], p[2], c[0], c[1], c[2], f], nm++ * 7); };
  const NP = 5;   // quantas placas o desenho mostra
  function placas() { const a = N.min, b = N.max, W = b[0] - a[0], Q = b[2] - a[2], per = 2 * (W + Q), r = []; for (let k = 0; k < NP; k++) { const s = (k + .33) * per / NP % per; r.push(s < W ? [a[0] + s, 1.1, a[2]] : s < W + Q ? [b[0], 1.1, a[2] + s - W] : s < 2 * W + Q ? [b[0] - (s - W - Q), 1.1, b[2]] : [a[0], 1.1, b[2] - (s - 2 * W - Q)]); } return r; }
  function dispara(cv, x, y, dt) {
    const n = Math.min(90, Math.ceil(dt * 2600)); for (let k = 0; k < n; k++) { const a = Math.random() * 2 * PI, r = Math.sqrt(Math.random()) * .17 / Math.max(.6, cv.asp ** .3), d = cv.raio(x + Math.cos(a) * r / cv.asp, y + Math.sin(a) * r), h = L.bate(cv.o, d); if (!h) continue; L.pinta(h, .30); if (k % 3 === 0) feixes.push({ p: h.p, v: 1 }); }
  }

  // ---------- linha do tempo ----------
  const tl = $('tempo'), tx = tl.getContext('2d'), JAN = 600; let tlAnt = 0;
  const comodo = (x) => { const c = N.comodos.find((q) => x >= q.x0 && x < q.x1); return c ? c.nome : ''; };
  function faixa(tv) {
    const w = tl.clientWidth, h = tl.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (tl.width !== Math.round(w * r)) { tl.width = Math.round(w * r); tl.height = Math.round(h * r); } tx.setTransform(r, 0, 0, r, 0, 0); tx.clearRect(0, 0, w, h);
    const dois = N.comodos.length === 2, t1 = P.t, t0 = Math.max(0, t1 - JAN), lab = dois ? 48 : 0, W = w - lab - 2, n = Math.floor(W / 3), base = dois ? h / 2 : h - 8; if (dois) { tx.font = '13px Geist, system-ui, sans-serif'; tx.fillStyle = '#a19d96'; tx.textBaseline = 'middle'; tx.fillText('quarto', 0, h * .25); tx.fillText('sala', 0, h * .76); }
    const A = new Float32Array(n), B = new Float32Array(n), i0 = Math.max(0, nH - Math.ceil((t1 - t0) * HZ) - 1); for (let i = i0; i < nH; i++) { const o = i * C, k = Math.floor((H[o] - t0) / (t1 - t0 || 1) * n); if (k < 0 || k >= n) continue; const a = dois && H[o + 1] >= N.comodos[1].x0 ? B : A; if (H[o + 6] > a[k]) a[k] = H[o + 6]; }
    for (let k = 0; k < n; k++) { const x = lab + k * 3, passou = t0 + (k + .5) / n * (t1 - t0) <= tv; tx.fillStyle = passou ? '#ffdcae' : 'rgba(255,220,174,.30)'; const a = A[k] * (dois ? h / 2 - 5 : h - 16), b = B[k] * (h / 2 - 5); if (a > 1.5) tx.fillRect(x, base - 1 - a, 2, a); if (b > 1.5) tx.fillRect(x, base + 1, 2, b); if (a <= 1.5 && b <= 1.5) { tx.fillStyle = 'rgba(236,232,225,.22)'; tx.fillRect(x, base - .5, 2, 1); } }
    const x = lab + lim((tv - t0) / (t1 - t0 || 1), 0, 1) * W; tx.fillStyle = '#ece8e1'; tx.fillRect(x - 1, 2, 2, h - 4); tl.setAttribute('aria-valuenow', Math.round((tv - t0) / (t1 - t0 || 1) * 100)); return { lab, W, t0, t1 };
  }
  let geo = null; const vaiTempo = (x) => { const u = lim((x - tl.getBoundingClientRect().left - geo.lab) / geo.W, 0, 1), t = geo.t0 + u * (geo.t1 - geo.t0); olhar = u > .992 ? null : t; }; let puxa = false;
  tl.addEventListener('pointerdown', (e) => { if (!geo) return; puxa = true; try { tl.setPointerCapture(e.pointerId); } catch (x) { } vaiTempo(e.clientX); }); tl.addEventListener('pointermove', (e) => { if (puxa) vaiTempo(e.clientX); }); for (const n of ['pointerup', 'pointercancel']) tl.addEventListener(n, () => puxa = false);
  tl.addEventListener('keydown', (e) => { const d = { ArrowLeft: -5, ArrowRight: 5, PageUp: 30, PageDown: -30 }[e.key]; if (e.key === 'End') olhar = null; else if (e.key === 'Home') olhar = Math.max(0, P.t - JAN); else if (d) { const t = (olhar === null ? P.t : olhar) + d; olhar = t >= P.t ? null : Math.max(0, P.t - JAN, t); } else return; e.preventDefault(); });
  $('vivo').onclick = () => { olhar = null; };

  // ---------- frase grande ----------
  let fraseAnt = ''; function frase(v) {
    const c = N.comodos.length ? comodo(v.x) : ''; let f, ap = false; if (frente < 1.05) f = N.exemplo ? 'Escaneando a casa.' : 'Escaneando o seu lugar.'; else if (!N.mapa.area) f = 'Seu lugar, em pontinhos.'; else if (v.amp > .25) f = c ? 'Andando ' + c + '.' : 'Alguém está andando.'; else if (v.pres > .45) f = 'Parou.'; else { f = 'Sumiu no escuro.'; ap = true; }
    if (f !== fraseAnt) { fraseAnt = f; $('estado').textContent = f; $('estado').classList.toggle('apagado', ap); $('dica').style.visibility = frente < 1.05 || !N.mapa.area ? 'hidden' : ''; }
  }

  // ---------- dedo e mouse ----------
  const dedos = new Map(); let ini = null, pinca = 0, mira = null; const ndc = (e) => { const r = cena.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
  cena.addEventListener('pointerdown', (e) => { cena.focus({ preventScroll: true }); try { cena.setPointerCapture(e.pointerId); } catch (x) { } dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) { ini = { x: e.clientX, y: e.clientY, t: performance.now(), and: 0, bot: e.button }; if (laserOn && e.button === 0) mira = ndc(e); } else { ini = null; mira = null; pinca = 0; } if (frente < 1.05 && intro > .4) frente = 1.05; cena.classList.add('pega'); });
  cena.addEventListener('pointermove', (e) => {
    const a = dedos.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 1) { if (ini) ini.and += Math.abs(dx) + Math.abs(dy); if (mira) { mira = ndc(e); return; } if (ini && ini.and < 6) return; mexeu = true; if (ini && (ini.bot === 2 || e.shiftKey)) return anda(dx, dy); const s = modo === 'dentro' ? -.0032 : .0055; meta.yaw -= dx * s; meta.pitch = lim(meta.pitch + dy * s, modo === 'dentro' ? -1.2 : .12, 1.5607); }
    else if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); mexeu = true; if (pinca) zoom(pinca / d); pinca = d; anda(dx / 2, dy / 2); }
  });
  const solta = (e) => { if (!dedos.delete(e.pointerId)) return; pinca = 0; cena.classList.remove('pega'); if (ini && e.type === 'pointerup' && !mira && ini.bot === 0 && ini.and < 9 && performance.now() - ini.t < 450) tocou(ndc(e)); mira = null; ini = null; }; cena.addEventListener('pointerup', solta); cena.addEventListener('pointercancel', solta); cena.addEventListener('contextmenu', (e) => e.preventDefault());
  const zoom = (f) => { if (modo === 'dentro') meta.fov = lim(meta.fov * f, .5, 1.8); else meta.dist = lim(meta.dist * f, 1.5, 60); }; cena.addEventListener('wheel', (e) => { e.preventDefault(); mexeu = true; zoom(Math.exp(lim(e.deltaY, -120, 120) * .0016)); }, { passive: false });
  function anda(dx, dy) { if (modo === 'dentro') return; const s = 2 * meta.dist * Math.tan(meta.fov / 2) / cena.clientHeight, c = Math.cos(meta.yaw), q = Math.sin(meta.yaw); meta.x = lim(meta.x - (c * dx + q * dy) * s, N.min[0] - 2, N.max[0] + 2); meta.z = lim(meta.z - (-q * dx + c * dy) * s, N.min[2] - 2, N.max[2] + 2); }
  let ultCam = null, alvoT = null; function tocou(p) { if (!ultCam || !N.mapa.area) return; const d = ultCam.raio(p[0], p[1]); if (d[1] > -.02) return; const t = -ultCam.o[1] / d[1], x = ultCam.o[0] + d[0] * t, z = ultCam.o[2] + d[2] * t; if (x < N.min[0] - .6 || x > N.max[0] + .6 || z < N.min[2] - .6 || z > N.max[2] + .6) return; olhar = null; congelar(false); const f = P.vaiPara(x, z); if (f) alvoT = { p: [f.x, .03, f.z], v: 1 }; if (!dicaFoi) { dicaFoi = true; $('dica').classList.add('foi'); } }

  // ---------- botões ----------
  function congelar(v) { P.congelado = v; if (v) { olhar = null; P.rota = []; } $('congela').setAttribute('aria-pressed', v); $('congela').textContent = v ? 'Descongelar' : 'Congelar'; }
  $('congela').onclick = () => congelar(!P.congelado);
  const laser = (v) => { laserOn = v; $('laser').setAttribute('aria-pressed', v); cena.classList.toggle('laser', v); $('dica').textContent = v ? 'Arraste para jogar o laser. Os pontos ficam acesos por um tempo.' : 'Toque no chão e a pessoa vai até lá.'; $('dica').classList.toggle('foi', !v && dicaFoi); }; $('laser').onclick = () => laser(!laserOn);
  for (const b of document.querySelectorAll('[data-vista]')) b.onclick = () => { mexeu = true; if (b.dataset.vista === 'dentro' && modo === 'dentro') lugar++; ajusta(b.dataset.vista); };
  const mostra = () => { $('ambV').textContent = aj.amb < 3 ? 'tudo preto' : aj.amb + '%'; $('pontoV').textContent = aj.ponto + '%'; $('erroV').textContent = aj.erro ? (aj.erro / 100).toFixed(2).replace('.', ',') + ' m' : 'nenhum'; for (const k of ['amb', 'ponto', 'erro']) $(k).value = aj[k]; for (const k of ['rastro', 'placas', 'real']) $(k).checked = aj[k]; if (P) P.erro = aj.erro / 100; };
  for (const k of ['amb', 'ponto', 'erro']) $(k).oninput = (e) => { aj[k] = +e.target.value; mostra(); guarda(); }; for (const k of ['rastro', 'placas', 'real']) $(k).onchange = (e) => { aj[k] = e.target.checked; guarda(); };
  const abre = (id, v) => { $(id).hidden = !v; if (id === 'ajustes') $('ajustar').setAttribute('aria-expanded', v); if (id === 'scan') { $('scanMsg').textContent = ''; if (v) $('scan').querySelector('.fecha').focus(); else $('meu').focus(); } };
  $('ajustar').onclick = () => abre('ajustes', $('ajustes').hidden); $('meu').onclick = () => { abre('ajustes', false); abre('scan', true); }; for (const b of document.querySelectorAll('[data-fecha]')) b.onclick = () => abre(b.dataset.fecha, false); $('scan').addEventListener('click', (e) => { if (e.target === $('scan')) abre('scan', false); });
  $('denovo').onclick = () => { abre('ajustes', false); frente = calmo ? 2 : 0; intro = 0; };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('scan').hidden) abre('scan', false); else if (!$('ajustes').hidden) { abre('ajustes', false); $('ajustar').focus(); } return; } if (!$('scan').hidden || /^(INPUT|BUTTON|A)$/.test(document.activeElement.tagName) || document.activeElement === tl || e.ctrlKey || e.metaKey || e.altKey) return; const v = { 1: 'casa', 2: 'cima', 3: 'dentro' }[e.key]; if (v) { mexeu = true; ajusta(v); } else if (e.key === ' ') congelar(!P.congelado); else if (e.key === 'l' || e.key === 'L') laser(!laserOn); else if (/^Arrow/.test(e.key)) { mexeu = true; const s = modo === 'dentro' ? -1 : 1; if (e.key === 'ArrowLeft') meta.yaw += .12 * s; if (e.key === 'ArrowRight') meta.yaw -= .12 * s; if (e.key === 'ArrowUp') meta.pitch = lim(meta.pitch + .08 * s, modo === 'dentro' ? -1.2 : .12, 1.5607); if (e.key === 'ArrowDown') meta.pitch = lim(meta.pitch - .08 * s, modo === 'dentro' ? -1.2 : .12, 1.5607); } else if (e.key === '+' || e.key === '=') zoom(.88); else if (e.key === '-') zoom(1.14); else return; e.preventDefault(); });

  // ---------- guardar o scan só neste aparelho ----------
  const banco = (modo, f) => new Promise((ok) => { try { const r = indexedDB.open('escuro', 1); r.onupgradeneeded = () => r.result.createObjectStore('scan'); r.onerror = () => ok(null); r.onsuccess = () => { try { const t = r.result.transaction('scan', modo), q = f(t.objectStore('scan')); t.oncomplete = () => { ok(q.result ?? true); r.result.close(); }; t.onerror = t.onabort = () => ok(null); } catch (e) { ok(null); } }; } catch (e) { ok(null); } });

  function usa(n, animar) {
    N = n; L = new E.Luz(N); D.poeNuvem(N, L); P = new E.Passeio(N.mapa, 5); nH = 0; olhar = null; tvAnt = 0; const t0 = 480; P.erro = aj.erro / 100; if (N.mapa.area) for (let i = 0; i < t0 * HZ; i++) { P.passo(1 / HZ); anota(); } else P.pres = 0; ultimo = P.t; refaz(P.t); tvAnt = P.t; congelar(false);     // já começa com 8 minutos de história simulada
    achaLugares(); ajusta('casa'); Object.assign(cam, meta); mexeu = false; frente = animar && !calmo ? 0 : 2; intro = 0; if (frente === 0) { cam.dist *= 1.35; cam.yaw -= .9; }
    $('selo').textContent = N.exemplo ? 'Simulação: a casa e a pessoa são inventadas.' : 'O lugar é o seu scan. A pessoa ainda é inventada.' + (N.semVideo ? ' As cores do vídeo não abriram neste navegador.' : '') + (N.mapa.area ? '' : ' Faltou chão para ela andar: escaneie o chão também.'); for (const k of ['exemplo', 'esquecer', 'deitar']) $(k).hidden = !!N.exemplo;
  }
  const LIM = dedo ? 260000 : 430000; let cru = null;
  async function abreScan(lista) {
    if (!lista || !lista.length) return; const m = $('scanMsg'), b = $('scanP'); b.hidden = false; b.value = 0; let onde = 'Abrindo o arquivo'; m.textContent = onde;
    try { const s = await E.lerScan(lista, (u, t) => { b.value = u * .8; if (t && t !== onde) m.textContent = onde = t; }); cru = s; m.textContent = 'Achando o chão e as paredes'; const n = await E.prepara(s, { max: LIM, aviso: (u) => b.value = .8 + u * .2 }); if (n.n < 2000) throw Object.assign(new Error('O scan tem poucos pontos. Grave de novo, mais devagar e com a luz acesa.'), { paraMostrar: true }); usa(n, true); abre('scan', false); await banco('readwrite', (o) => o.put(n, 'atual')); }
    catch (e) { if (!e.paraMostrar) console.error(e); m.textContent = e.paraMostrar ? e.message : 'Não consegui abrir esse arquivo. Tente exportar de novo pelo aplicativo.'; } finally { b.hidden = true; $('arq').value = ''; $('pasta').value = ''; }
  }
  $('arq').onchange = (e) => abreScan([...e.target.files]); $('pasta').onchange = (e) => abreScan([...e.target.files]); addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer.files.length) { abre('scan', true); abreScan([...e.dataTransfer.files]); } });
  $('deitar').onclick = async () => { const s = cru || { pos: N.pos.slice(), nor: N.nor.slice(), cor: N.temCor ? N.cor : null, tempo: N.tempo, caminho: [] }; E.deita(s); s.caminho = []; if (!cru) cru = s; const n = await E.prepara(s, { max: LIM }); usa(n, false); banco('readwrite', (o) => o.put(n, 'atual')); };
  async function casaExemplo(animar) { if (!exemplo) { const s = await E.casa.escaneia(dedo ? 330000 : 560000); exemplo = await E.prepara(s, { max: LIM }); } usa(exemplo, animar); }
  $('exemplo').onclick = () => { abre('ajustes', false); casaExemplo(true); }; $('esquecer').onclick = async () => { await banco('readwrite', (o) => o.delete('atual')); cru = null; abre('ajustes', false); casaExemplo(true); };

  // ---------- o laço de desenho ----------
  let ant = 0, soma = 0, conta = 0, PL = null;
  function laco(agora) {
    requestAnimationFrame(laco); if (!N) return; const real = Math.min(.25, (agora - ant) / 1000 || .016), dt = Math.min(.05, real); ant = agora; soma += real; if (++conta === 45) { const m = soma / 45; soma = conta = 0; if (m > .024 && !E.fixo) { if (parte > .45) parte = Math.max(.45, parte * .82); else if (escala > .6) escala *= .86; } } passo(dt);
  }
  function passo(dt) {
    intro += dt; if (frente < 1.05) { frente += dt / 6.2; if (frente >= 1.05) frente = 1.05; } else if (frente < 2) frente = Math.min(2, frente + dt * .55);
    if (N.mapa.area) { P.passo(dt); while (P.t - ultimo >= 1 / HZ) { ultimo += 1 / HZ; anota(); } } if (olhar !== null && !puxa) { olhar += dt; if (olhar >= P.t) olhar = null; } const tv = olhar === null ? P.t : olhar, v = noTempo(tv), pulo = tv - tvAnt; pessoaV = v;
    if (pulo < 0 || pulo > .4) refaz(tv); else { L.apaga(pulo); L.apagaRastro(pulo); } tvAnt = tv; const f = N.mapa.area ? forca(v) : 0; L.acende(v.x, v.z, f); if (f > .2) L.pisa(v.x, v.z, 1);
    const cv = ultCam = camera(dt); nl = nm = 0; if (mira) dispara(cv, mira[0], mira[1], dt); const boca = [0, 1, 2].map((k) => cv.o[k] + cv.f[k] * .4 - cv.u[k] * .16 + cv.r[k] * .05); for (let i = feixes.length - 1; i >= 0; i--) { const q = feixes[i]; risca(boca, q.p, [.55, .85, 1], .0, .16 * q.v); q.v -= dt * 9; if (q.v <= 0) feixes.splice(i, 1); }
    if (aj.placas) { if (!PL || PL.N !== N) PL = { N, p: placas() }; const q = PL.p; for (let i = 0; i < NP; i++) { marca(q[i], [.75, .9, 1], .8); for (let j = i + 1; j < NP; j++) { const a = q[i], b = q[j], e = Math.hypot(a[0] - v.x, a[2] - v.z) + Math.hypot(b[0] - v.x, b[2] - v.z) - Math.hypot(a[0] - b[0], a[2] - b[2]), t = f * Math.exp(-e / .3); risca(a, b, [.6 + .4 * t, .82, 1 - .35 * t], .05 + .5 * t, .05 + .5 * t); } } }
    if (aj.real && N.mapa.area) { marca([v.rx, .03, v.rz], [.6, .9, 1], 1); risca([v.rx, .03, v.rz], [v.x, .03, v.z], [.6, .9, 1], .5, .1); } if (alvoT) { marca(alvoT.p, [1, .85, .6], alvoT.v * .9); alvoT.v -= dt * .8; if (alvoT.v <= 0) alvoT = null; }
    if (frente < 1.05 && N.caminho.length > 1) { const K = N.caminho; let i = 1; while (i < K.length && K[i].t <= frente) { if (i % 2 === 0 && frente - K[i].t < .22) { const u = 1 - (frente - K[i].t) / .22; risca([K[i - 2].x, K[i - 2].y, K[i - 2].z], [K[i].x, K[i].y, K[i].z], [.6, .88, 1], .4 * u, .4 * u); } i++; } const q = K[Math.min(K.length - 1, i)]; marca([q.x, q.y, q.z], [.7, .92, 1], 1); }
    corpo.pose(v.x, v.z, v.rumo, v.fase, Math.min(1, v.amp), v.pres, tv); const a = aj.amb / 100, entra = lim((frente - 1.02) / .5, 0, 1);
    const dpr = Math.min(dedo ? 2 : 2, devicePixelRatio || 1) * escala, w = Math.max(2, Math.round(cena.clientWidth * dpr)), h = Math.max(2, Math.round(cena.clientHeight * dpr)); if (cena.width !== w || cena.height !== h) { cena.width = w; cena.height = h; }
    D.quadro({ w, h, dpr, cam: cv, parte, ponto: aj.ponto / 100, ambiente: a * a * 2.2 * entra, frente: frente >= 1.05 ? 1 + (frente - 1.0) * 1.0 + (frente >= 2 ? 9 : 0) : frente, pessoa: [v.x, 1.05, v.z], raioX: modo === 'cima' || !N.mapa.area ? 0 : Math.min(1, v.pres * 1.2) * entra, rastro: aj.rastro ? entra : 0, corte, altCorte: corte ? N.alt - .06 : 99, corpo: N.mapa.area ? entra * lim(v.pres * 1.6, 0, 1) : 0, linhas: lin.subarray(0, nl * 7), marcas: marc.subarray(0, nm * 7) });
    if (agoraF++ % 6 === 0) { geo = faixa(tv); frase(v); const d = P.t - tv; $('hora').textContent = d < .5 ? 'Agora' : 'Há ' + (d < 60 ? Math.round(d) + ' s' : Math.floor(d / 60) + ' min ' + String(Math.round(d % 60) % 60).padStart(2, '0')); $('vivo').hidden = d < .5; }
  }
  let agoraF = 0;
  const mede = () => document.documentElement.style.setProperty('--altura', $('painel').offsetHeight + 16 + 'px'); let aspAnt = 0; const ro = new ResizeObserver(() => { mede(); if (N && Math.abs(asp() - aspAnt) > .12) { aspAnt = asp(); ajusta(modo); } }); ro.observe(cena); ro.observe($('painel'));

  (async function () {
    mostra(); mede(); try { D = new E.Desenho(cena); } catch (e) { console.error(e); $('carga').textContent = 'Este navegador não consegue desenhar em 3D. Tente no Chrome, no Edge ou no Safari atualizado.'; return; }
    corpo = new E.Corpo(dedo ? 9000 : 13000); D.poeCorpo(corpo); cena.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }); cena.addEventListener('webglcontextrestored', () => location.reload());
    const g = await banco('readonly', (o) => o.get('atual')); if (g && g.pos && g.mapa) usa(g, true); else await casaExemplo(true); aspAnt = asp(); mostra(); $('carga').classList.add('foi'); requestAnimationFrame((t) => { ant = t; laco(t); });
    E.app = { passo, aj, cam, meta, abreScan, get N() { return N; }, get P() { return P; }, get L() { return L; }, get v() { return pessoaV; }, D, ajusta, congelar, laser, mira: (m) => mira = m, frente: (f) => frente = f, olhar: (t) => olhar = t, parte: (p) => parte = p, estado: () => ({ frente, olhar, nH, parte, escala, modo }) };
  })();
})();
