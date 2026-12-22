/* A casa de exemplo, INVENTADA. Um "iPhone" de mentira anda por ela e lança raios, como o LiDAR de verdade:
   por isso aparecem as sombras atrás dos móveis e os cantos mais ralos, igual a um scan real. */
(function () {
  'use strict';
  const E = window.Escuro = window.Escuro || {};
  const PI = Math.PI;

  E.sorteio = function (semente) {              // números "ao acaso" que se repetem sempre iguais
    let a = semente >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const CAIXA = 0, CILINDRO = 1, ELIPSE = 2;
  function giro(rx, ry, rz) {                   // matriz 3x3 (colunas = eixos do objeto)
    const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
    return [c * e + d * b * f, a * f, -d * e + c * b * f, -c * f + d * b * e, a * e, d * f + c * b * e, d * a, -b, c * a];
  }

  function moveis() {
    const G = [], rnd = E.sorteio(7);
    let g;
    const grupo = (nome) => { g = { nome, p: [] }; G.push(g); };
    const add = (tipo, c, h, cor, o) => {
      o = o || {};
      g.p.push({ tipo, c, h, cor, tex: o.tex || '', R: giro(o.rx || 0, o.ry || 0, o.rz || 0), raio: tipo === CILINDRO ? Math.hypot(h[0], h[1]) : Math.hypot(h[0], h[1], h[2]) });
    };
    const caixa = (c, h, cor, o) => add(CAIXA, c, h, cor, o);
    const cil = (c, r, meia, cor, o) => add(CILINDRO, c, [r, meia, r], cor, o);
    const eli = (c, h, cor, o) => add(ELIPSE, c, h, cor, o);
    const madeira = [.58, .39, .24], clara = [.78, .62, .44], branco = [.86, .85, .82], preto = [.09, .09, .1], metal = [.55, .56, .58];
    const parede = [.80, .77, .70], salaCor = [.55, .66, .64];

    grupo('chao'); caixa([3.5, -.05, 2], [3.6, .05, 2.1], [.60, .43, .29], { tex: 'tabua' });
    grupo('teto'); caixa([3.5, 2.65, 2], [3.6, .05, 2.1], [.88, .87, .84]);
    grupo('p1'); caixa([-.05, 1.3, 2], [.05, 1.3, 2.1], parede);
    grupo('p2'); caixa([7.05, 1.3, 2], [.05, 1.3, 2.1], salaCor);
    grupo('p3'); caixa([1.75, 1.3, 4.05], [1.75, 1.3, .05], parede); caixa([5.25, 1.3, 4.05], [1.75, 1.3, .05], salaCor);
    // parede da janela: quatro pedaços em volta do vão (o vidro não devolve o laser: fica um buraco)
    grupo('p4');
    caixa([.95, 1.3, -.05], [.95, 1.3, .05], parede); caixa([3.27, 1.3, -.05], [.27, 1.3, .05], parede);
    caixa([2.45, .5, -.05], [.55, .5, .05], parede); caixa([2.45, 2.38, -.05], [.55, .22, .05], parede);
    caixa([5.25, 1.3, -.05], [1.75, 1.3, .05], salaCor);
    grupo('divisoria');
    caixa([3.5, 1.3, 1.375], [.06, 1.3, 1.375], parede); caixa([3.5, 1.3, 3.8], [.06, 1.3, .2], parede); caixa([3.5, 2.35, 3.175], [.06, .25, .425], parede);
    grupo('batente'); for (const z of [2.74, 3.61]) caixa([3.5, 1.05, z], [.08, 1.05, .03], branco); caixa([3.5, 2.11, 3.175], [.08, .03, .46], branco);
    grupo('porta'); caixa([3.02, 1.03, 3.7], [.4, 1.02, .02], branco); eli([2.68, 1.0, 3.65], [.05, .02, .03], metal);
    grupo('rodape'); caixa([.01, .05, 2], [.012, .05, 2], branco); caixa([6.99, .05, 2], [.012, .05, 2], branco); caixa([3.43, .05, 1.37], [.012, .05, 1.37], branco); caixa([3.57, .05, 1.37], [.012, .05, 1.37], branco);

    // ---- quarto ----
    grupo('cama');
    caixa([.60, .17, 1.12], [.52, .10, 1.02], madeira, { tex: 'veio' }); caixa([.60, .36, 1.12], [.50, .10, 1.0], [.88, .87, .84]);
    caixa([.60, .55, .05], [.54, .5, .035], madeira, { tex: 'veio' }); eli([.60, .53, .36], [.36, .08, .2], [.93, .92, .9]);
    eli([.60, .44, 1.45], [.55, .11, .74], [.20, .33, .52], { tex: 'coberta' }); caixa([.60, .40, 1.45], [.53, .095, .68], [.20, .33, .52], { tex: 'coberta' });
    grupo('criado'); caixa([1.42, .26, .26], [.2, .24, .19], clara, { tex: 'veio' }); caixa([1.42, .30, .455], [.17, .09, .008], branco);
    cil([1.42, .52, .25], .07, .02, metal); cil([1.42, .62, .25], .012, .09, metal); cil([1.42, .76, .25], .11, .08, [.95, .85, .62]);
    grupo('guardaroupa'); caixa([.85, 1.07, 3.7], [.8, 1.05, .28], clara, { tex: 'veio' });
    for (const x of [.32, .85, 1.38]) caixa([x, 1.07, 3.41], [.255, 1.0, .012], [.84, .70, .53], { tex: 'veio' }); for (const x of [.53, .65, 1.18]) cil([x, 1.05, 3.385], .009, .09, metal);
    caixa([.5, 2.2, 3.7], [.28, .08, .22], [.45, .32, .22]); caixa([1.15, 2.18, 3.68], [.22, .06, .2], [.62, .2, .18]);
    grupo('mesa'); caixa([3.13, .735, 1.02], [.31, .018, .72], clara, { tex: 'veio' }); for (const z of [.34, 1.70]) { caixa([2.87, .36, z], [.02, .36, .02], preto); caixa([3.40, .36, z], [.02, .36, .02], preto); }
    caixa([3.32, 1.05, 1.02], [.015, .19, .34], preto, { tex: 'tela' }); caixa([3.33, .83, 1.02], [.02, .08, .03], preto); caixa([3.30, .76, 1.02], [.08, .008, .13], preto);
    caixa([3.04, .765, 1.02], [.07, .01, .21], [.2, .2, .22]); eli([3.04, .77, 1.36], [.05, .02, .03], [.15, .15, .16]); cil([3.22, .80, .52], .038, .05, [.75, .25, .2]);
    caixa([3.16, .78, 1.58], [.11, .02, .08], [.24, .42, .36]); caixa([3.17, .81, 1.57], [.10, .015, .075], [.72, .55, .2]);
    caixa([3.22, .23, .56], [.2, .22, .1], preto);
    grupo('prateleira'); caixa([3.32, 1.62, 1.02], [.11, .012, .6], clara, { tex: 'veio' });
    { let z = .48; while (z < 1.5) { const l = .012 + rnd() * .022, h = .085 + rnd() * .05; if (rnd() < .85) caixa([3.33, 1.635 + h, z + l], [.075, h, l], [.2 + rnd() * .6, .15 + rnd() * .5, .15 + rnd() * .5]); z += 2 * l + .002; } }
    grupo('cadeira'); cadeiraGiro([2.42, 1.08], -PI / 2 + .35);
    function cadeiraGiro(p, a) {
      const c = Math.cos(a), s = Math.sin(a), w = (x, z) => [p[0] + c * x + s * z, p[1] - s * x + c * z];
      caixa([p[0], .47, p[1]], [.24, .045, .24], preto, { ry: a }); let q = w(0, -.25); caixa([q[0], .86, q[1]], [.22, .32, .035], [.13, .13, .15], { ry: a, rx: -.12 });
      cil([p[0], .28, p[1]], .025, .16, metal); for (let k = 0; k < 5; k++) { const b = a + k * PI * .4; caixa([p[0] + Math.sin(b) * .14, .08, p[1] + Math.cos(b) * .14], [.02, .015, .14], preto, { ry: b }); eli([p[0] + Math.sin(b) * .28, .03, p[1] + Math.cos(b) * .28], [.03, .03, .03], preto); }
      for (const x of [-.27, .27]) { q = w(x, 0); caixa([q[0], .66, q[1]], [.025, .015, .13], preto, { ry: a }); caixa([q[0], .57, q[1]], [.015, .09, .02], preto, { ry: a }); }
    }
    grupo('tapete1'); cil([1.85, .008, 2.2], .78, .008, [.72, .35, .28], { tex: 'aneis' });
    grupo('cortina'); for (let k = 0; k < 8; k++) { cil([1.80 + k * .055, 1.3, .07 + (k % 2) * .025], .034, .95, [.82, .74, .60]); cil([2.72 + k * .055, 1.3, .07 + (k % 2) * .025], .034, .95, [.82, .74, .60]); } cil([2.45, 2.27, .08], .012, .78, metal, { rz: PI / 2 });
    grupo('mochila'); eli([1.98, .2, 3.62], [.16, .22, .13], [.7, .28, .16], { rx: -.15 }); eli([1.98, .14, 3.49], [.11, .1, .06], [.55, .2, .12]);
    grupo('tenis'); eli([1.42, .045, 1.02], [.05, .045, .13], [.85, .85, .86], { ry: .3 }); eli([1.56, .045, .98], [.05, .045, .13], [.85, .85, .86], { ry: -.2 }); eli([2.62, .11, 2.2], [.11, .11, .11], [.9, .9, .88], { tex: 'bola' });
    grupo('violao'); eli([.27, .24, 2.66], [.19, .2, .05], [.74, .45, .18], { rx: -.2 }); eli([.27, .5, 2.6], [.145, .15, .045], [.74, .45, .18], { rx: -.2 }); caixa([.27, .86, 2.53], [.026, .3, .012], [.25, .15, .1], { rx: -.2 }); caixa([.27, 1.21, 2.455], [.04, .07, .012], [.25, .15, .1], { rx: -.2 }); caixa([.27, .5, 2.42], [.16, .01, .14], preto);
    grupo('poster'); caixa([.006, 1.62, 1.1], [.008, .36, .26], [.85, .3, .2], { tex: 'poster' }); caixa([.006, 1.55, 1.85], [.008, .22, .16], [.2, .45, .6], { tex: 'poster' });
    grupo('luz1'); cil([1.75, 2.57, 2], .2, .035, [.95, .94, .9]);

    // ---- sala ----
    grupo('sofa'); const S = [.46, .43, .40];
    caixa([5.55, .22, 3.5], [1.0, .16, .4], S); caixa([5.55, .55, 3.86], [1.0, .32, .1], S); for (const x of [4.63, 6.47]) { caixa([x, .36, 3.5], [.1, .28, .41], S); cil([x, .64, 3.5], .1, .4, S, { rx: PI / 2 }); }
    for (const x of [5.12, 5.98]) { caixa([x, .43, 3.42], [.41, .07, .34], [.52, .49, .45]); eli([x, .64, 3.7], [.38, .2, .1], [.52, .49, .45], { rx: -.2 }); }
    eli([4.9, .62, 3.5], [.19, .18, .07], [.82, .56, .2], { rx: -.45, ry: .5 }); eli([6.2, .62, 3.5], [.19, .18, .07], [.24, .42, .46], { rx: -.45, ry: -.4 });
    grupo('rack'); caixa([5.65, .25, .24], [.85, .2, .2], madeira, { tex: 'veio' }); for (const x of [5.1, 5.65, 6.2]) caixa([x, .25, .445], [.255, .16, .008], [.66, .46, .30], { tex: 'veio' });
    caixa([5.65, .92, .2], [.6, .345, .02], preto, { tex: 'tela' }); caixa([5.65, .52, .2], [.2, .05, .05], preto); caixa([5.0, .48, .24], [.09, .03, .07], [.2, .2, .22]); cil([6.35, .56, .24], .05, .11, [.3, .5, .55]);
    grupo('centro'); cil([5.55, .37, 2.35], .40, .018, madeira, { tex: 'aneis' }); for (let k = 0; k < 3; k++) cil([5.55 + Math.cos(k * 2.09) * .26, .18, 2.35 + Math.sin(k * 2.09) * .26], .018, .18, preto); caixa([5.47, .4, 2.28], [.1, .012, .075], [.75, .72, .66], { ry: .4 }); cil([5.70, .44, 2.46], .035, .05, [.85, .85, .83]);
    grupo('tapete2'); caixa([5.55, .007, 2.35], [1.05, .007, .72], [.70, .64, .54], { tex: 'listras' });
    grupo('estante'); for (const z of [1.02, 2.0]) caixa([6.83, .98, z], [.15, .98, .012], madeira, { tex: 'veio' }); caixa([6.975, .98, 1.51], [.008, .98, .49], madeira, { tex: 'veio' });
    for (let k = 0; k < 6; k++) caixa([6.83, .03 + k * .385, 1.51], [.15, .011, .49], madeira, { tex: 'veio' });
    for (let k = 0; k < 5; k++) { grupo('livros' + k); let z = 1.05; const y = .045 + k * .385; while (z < 1.95) { const l = .012 + rnd() * .024, h = .09 + rnd() * .065; if (rnd() < .8) caixa([6.86, y + h, z + l], [.085 + rnd() * .03, h, l], [.15 + rnd() * .65, .12 + rnd() * .5, .12 + rnd() * .45]); else if (rnd() < .4) { eli([6.84, y + .07, z + .07], [.07, .07, .07], [.7, .6, .45]); z += .12; } z += 2 * l + .003; } }
    grupo('planta'); cil([6.62, .17, .42], .17, .17, [.78, .74, .68]); cil([6.62, .55, .42], .018, .3, [.35, .25, .15]);
    for (let k = 0; k < 20; k++) { const a = k * 2.4, h = .62 + k * .043, r = .30 - k * .008; eli([6.62 + Math.cos(a) * r * .75, h, .42 + Math.sin(a) * r * .75], [.17, .012, .065], [.20 + rnd() * .1, .42 + rnd() * .16, .18], { ry: -a, rz: .5 - k * .02 }); }
    grupo('luminaria'); cil([6.76, .015, 3.05], .14, .015, preto); cil([6.76, .8, 3.05], .012, .78, metal); cil([6.76, 1.6, 3.05], .17, .13, [.95, .88, .7]);
    grupo('jantar'); cil([4.28, .735, .95], .42, .018, branco); cil([4.28, .37, .95], .035, .36, branco); cil([4.28, .015, .95], .24, .015, branco); eli([4.28, .79, .95], [.13, .05, .13], [.62, .4, .22]); for (const [x, z, c] of [[4.22, .93, [.85, .3, .15]], [4.33, .98, [.85, .62, .15]], [4.28, .9, [.45, .6, .2]]]) eli([x, .84, z], [.042, .042, .042], c);
    for (const [x, z, a] of [[4.28, 1.62, PI], [4.0, .3, .35]]) {
      grupo('cad' + x); const c = Math.cos(a), s = Math.sin(a), w = (u, v) => [x + c * u + s * v, z - s * u + c * v];
      caixa([x, .45, z], [.19, .015, .19], clara, { ry: a }); const b = w(0, -.18); caixa([b[0], .72, b[1]], [.18, .12, .012], clara, { ry: a });
      for (const [u, v] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) { const q = w(u, v), alto = v < 0 ? .42 : .22; cil([q[0], alto, q[1]], .012, alto, clara); }
    }
    grupo('ventilador'); cil([5.4, 2.48, 2], .02, .12, branco); cil([5.4, 2.34, 2], .09, .05, branco); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + .4; caixa([5.4 + Math.sin(a) * .36, 2.36, 2 + Math.cos(a) * .36], [.06, .006, .27], clara, { ry: a }); }
    grupo('quadro'); caixa([5.6, 1.6, 3.99], [.42, .28, .012], [.8, .7, .5], { tex: 'poster' }); caixa([6.985, 1.55, 2.75], [.012, .2, .15], [.3, .4, .5], { tex: 'poster' });

    for (const q of G) {                         // esfera em volta de cada grupo, para descartar raios depressa
      const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
      for (const p of q.p) for (let k = 0; k < 3; k++) {
        const e = Math.abs(p.R[k]) * p.h[0] + Math.abs(p.R[3 + k]) * p.h[1] + Math.abs(p.R[6 + k]) * p.h[2];
        a[k] = Math.min(a[k], p.c[k] - e); b[k] = Math.max(b[k], p.c[k] + e);
      }
      q.a = a; q.b = b;
    }
    return G;
  }

  const hit = { t: 0, n: [0, 0, 0], p: null, l: [0, 0, 0] };
  function raio(G, ox, oy, oz, dx, dy, dz, tmax) {
    hit.t = tmax; hit.p = null;
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    for (const g of G) {
      let t0 = (g.a[0] - ox) * ix, t1 = (g.b[0] - ox) * ix, u; if (t0 > t1) { u = t0; t0 = t1; t1 = u; }
      let a = (g.a[1] - oy) * iy, b = (g.b[1] - oy) * iy; if (a > b) { u = a; a = b; b = u; } if (a > t0) t0 = a; if (b < t1) t1 = b;
      a = (g.a[2] - oz) * iz; b = (g.b[2] - oz) * iz; if (a > b) { u = a; a = b; b = u; } if (a > t0) t0 = a; if (b < t1) t1 = b;
      if (t1 < Math.max(t0, 0) || t0 > hit.t) continue;
      for (const p of g.p) {
        const wx = ox - p.c[0], wy = oy - p.c[1], wz = oz - p.c[2], bb = wx * dx + wy * dy + wz * dz;
        if (wx * wx + wy * wy + wz * wz - bb * bb > p.raio * p.raio) continue;
        const R = p.R, h = p.h;
        const px = R[0] * wx + R[1] * wy + R[2] * wz, py = R[3] * wx + R[4] * wy + R[5] * wz, pz = R[6] * wx + R[7] * wy + R[8] * wz;
        const vx = R[0] * dx + R[1] * dy + R[2] * dz, vy = R[3] * dx + R[4] * dy + R[5] * dz, vz = R[6] * dx + R[7] * dy + R[8] * dz;
        let t = -1, nx = 0, ny = 0, nz = 0;
        if (p.tipo === CAIXA) {
          const mx = 1 / vx, my = 1 / vy, mz = 1 / vz, kx = Math.abs(mx) * h[0], ky = Math.abs(my) * h[1], kz = Math.abs(mz) * h[2];
          const ax = -px * mx - kx, ay = -py * my - ky, az = -pz * mz - kz, tn = Math.max(ax, ay, az), tf = Math.min(-px * mx + kx, -py * my + ky, -pz * mz + kz);
          if (tn > tf || tn <= 1e-3) continue; t = tn; if (tn === ax) nx = -Math.sign(vx); else if (tn === ay) ny = -Math.sign(vy); else nz = -Math.sign(vz);
        } else if (p.tipo === CILINDRO) {
          const A = vx * vx + vz * vz, B = px * vx + pz * vz, C = px * px + pz * pz - h[0] * h[0], D = B * B - A * C; if (D < 0) continue;
          t = (-B - Math.sqrt(D)) / A; let y = py + t * vy;
          if (!(t > 1e-3 && Math.abs(y) < h[1])) { t = (-Math.sign(vy) * h[1] - py) / vy; const x = px + t * vx, z = pz + t * vz; if (!(t > 1e-3) || x * x + z * z > h[0] * h[0]) continue; ny = -Math.sign(vy); }
          else { nx = (px + t * vx) / h[0]; nz = (pz + t * vz) / h[0]; }
        } else {
          const ax = px / h[0], ay = py / h[1], az = pz / h[2], bx = vx / h[0], by = vy / h[1], bz = vz / h[2];
          const A = bx * bx + by * by + bz * bz, B = ax * bx + ay * by + az * bz, C = ax * ax + ay * ay + az * az - 1, D = B * B - A * C; if (D < 0) continue;
          t = (-B - Math.sqrt(D)) / A; if (t <= 1e-3) continue; nx = (ax + t * bx) / h[0]; ny = (ay + t * by) / h[1]; nz = (az + t * bz) / h[2]; const m = 1 / Math.hypot(nx, ny, nz); nx *= m; ny *= m; nz *= m;
        }
        if (t >= hit.t) continue;
        hit.t = t; hit.p = p; hit.l[0] = px + t * vx; hit.l[1] = py + t * vy; hit.l[2] = pz + t * vz;
        hit.n[0] = R[0] * nx + R[3] * ny + R[6] * nz; hit.n[1] = R[1] * nx + R[4] * ny + R[7] * nz; hit.n[2] = R[2] * nx + R[5] * ny + R[8] * nz;
      }
    }
    return hit.p !== null;
  }

  const fr = (x) => x - Math.floor(x), ru = (x) => fr(Math.sin(x * 127.1) * 43758.5453);
  function pinta(p, l, n, x, y, z, out) {
    let k = 1, r = p.cor[0], g = p.cor[1], b = p.cor[2];
    switch (p.tex) {
      case 'tabua': { const i = Math.floor(z / .14), j = Math.floor((x + ru(i) * 2) / 1.1); k = .82 + .26 * ru(i * 7 + j * 13) + .05 * Math.sin(x * 40 + ru(i) * 30 + Math.sin(z * 90)); if (fr(z / .14) < .05) k *= .55; break; }
      case 'veio': k = .92 + .1 * Math.sin(l[1] * 55 + 3 * Math.sin(l[0] * 9 + l[2] * 7)); break;
      case 'coberta': { const q = (Math.floor((x + 9) / .13) + Math.floor((z + 9) / .13)) % 2; k = q ? 1 : .72; break; }
      case 'aneis': { const d = Math.hypot(l[0], l[2]); if (p.h[0] > .5) { const q = Math.floor(d / .11) % 3; if (q === 1) { r = .86; g = .78; b = .64; } else if (q === 2) { r = .24; g = .36; b = .42; } } else k = .9 + .12 * Math.sin(d * 120); break; }
      case 'listras': { const q = Math.floor((l[0] + 2) / .1) % 6; if (q === 1) { r = .36; g = .30; b = .26; } else if (q === 3) { r = .66; g = .36; b = .24; } break; }
      case 'tela': if (Math.abs(n[0]) > .5 || Math.abs(n[2]) > .5) { r = .05; g = .06; b = .08; } break;
      case 'poster': { const u = p.h[0] < .02 ? l[2] / p.h[2] : l[0] / p.h[0], v = l[1] / p.h[1], d = Math.hypot(u * .8, v * 1.0 - .2); if (d < .5) { r = .95; g = .8; b = .5; } else if (v < -.35 + .2 * Math.sin(u * 4)) { r *= .3; g *= .5; b *= .7; } if (Math.max(Math.abs(u), Math.abs(v)) > .92) { r = g = b = .9; } break; }
      case 'bola': k = Math.sin(l[0] * 45) * Math.sin(l[1] * 45) * Math.sin(l[2] * 45) > .25 ? .2 : 1; break;
    }
    const wx = 2.45 - x, wy = 1.7 - y, wz = -.6 - z, m = Math.hypot(wx, wy, wz);      // luz do dia entrando pela janela, bem de leve
    const dia = x < 3.5 ? Math.max(0, (n[0] * wx + n[1] * wy + n[2] * wz) / m) / (1 + .12 * m * m) : .3;
    const canto = Math.min(1, .72 + Math.min(y, 2.6 - y, .5) * .6);
    k *= (.68 + .5 * dia) * canto; out[0] = Math.min(1, r * k); out[1] = Math.min(1, g * k); out[2] = Math.min(1, b * k);
  }

  const ROTA = [[5.0, 2.95], [4.35, 2.55], [4.75, 1.65], [5.6, 1.1], [6.3, 1.2], [6.35, 2.2], [5.6, 2.95], [4.5, 3.0], [3.9, 3.15], [3.3, 3.15], [2.7, 2.9], [2.1, 2.6], [1.5, 2.2], [1.45, 1.5], [1.85, .8], [2.3, 1.75], [1.4, 2.75], [.75, 2.55], [1.7, 2.9], [2.6, 2.6]];
  function curva(P, u) {
    const n = P.length - 1, s = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(s), t = s - i;
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)], f = (k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
    return [f(0), f(1)];
  }
  function pose(u) {                             // onde o iPhone está e para onde aponta, no instante u (0 a 1)
    const p = curva(ROTA, u), yaw = u * PI * 2 * 5.2 + .6 * Math.sin(u * 31), pitch = -.12 + .72 * Math.sin(u * PI * 2 * 13);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return { o: [p[0], 1.38 + .06 * Math.sin(u * 90), p[1]], f: [sy * cp, sp, cy * cp], r: [cy, 0, -sy], u: [-sy * sp, cp, -cy * sp] };
  }

  E.casa = {
    moveis, raio, hit, pose,
    /* Escaneia a casa de exemplo. Devolve pontos crus, na mesma forma que um scan de verdade. */
    async escaneia(raios, aviso) {
      const G = moveis(), rnd = E.sorteio(42), quadros = 640, porQ = Math.round(raios / quadros), N = quadros * porQ;
      const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), cor = new Uint8Array(N * 3), tempo = new Float32Array(N), cam = [], c = [0, 0, 0];
      const lado = Math.round(Math.sqrt(porQ * 1.3)), tv = Math.tan(.56), th = Math.tan(.43); let k = 0, relogio = performance.now();
      for (let q = 0; q < quadros; q++) {
        const u = q / (quadros - 1), P = pose(u), o = P.o; cam.push({ t: u * 64, x: o[0], y: o[1], z: o[2] });
        for (let i = 0; i < porQ; i++) {
          const v = ((Math.floor(i / (porQ / lado)) + rnd()) / lado * 2 - 1) * tv, h = (rnd() * 2 - 1) * th;
          let dx = P.f[0] + P.r[0] * h + P.u[0] * v, dy = P.f[1] + P.u[1] * v, dz = P.f[2] + P.r[2] * h + P.u[2] * v; const m = 1 / Math.hypot(dx, dy, dz); dx *= m; dy *= m; dz *= m;
          if (!raio(G, o[0], o[1], o[2], dx, dy, dz, 5)) continue;
          const g = (rnd() + rnd() + rnd() - 1.5) * 1.6, t = hit.t + g * (.0025 + .0012 * hit.t), x = o[0] + dx * t, y = o[1] + dy * t, z = o[2] + dz * t;
          pinta(hit.p, hit.l, hit.n, x, y, z, c);
          pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; nor.set(hit.n, k * 3);
          for (let j = 0; j < 3; j++) cor[k * 3 + j] = 255 * c[j]; tempo[k++] = u * 64;
        }
        if (performance.now() - relogio > 24) { aviso && aviso(u); await new Promise((r) => setTimeout(r)); relogio = performance.now(); }
      }
      return { pos: pos.subarray(0, k * 3), nor: nor.subarray(0, k * 3), cor: cor.subarray(0, k * 3), tempo: tempo.subarray(0, k), caminho: cam, exemplo: true, comodos: [{ nome: 'no quarto', x0: -1, x1: 3.5 }, { nome: 'na sala', x0: 3.5, x1: 8 }] };
    }
  };
})();
