// Cálculos do painel de crédito, sem nada de tela.
(function (raiz) {
  'use strict';
  const soma = (a, f = (x) => x) => a.reduce((t, x) => t + f(x), 0);
  const lim = (x, a, b) => Math.min(b, Math.max(a, x));
  const DEFAULT = 60; // Dias de atraso que contam como inadimplência no modelo.
  const BAIXA = 360; // Depois disso o título sai da carteira como perda, e o cliente segue em cobrança.
  const JANELA = 90; // O modelo olha os títulos que vencem nos próximos 90 dias.
  const VARS = [['Atraso médio em 6 meses', 'dias'], ['Maior atraso em aberto hoje', 'dias'], ['Uso do limite', '%'], ['Tempo de relacionamento', 'meses'], ['Ritmo de compra', '%']];
  const NOTAS = [['A', 0.03], ['B', 0.06], ['C', 0.12], ['D', 1.01]];
  const nota = (p) => NOTAS.find((n) => p < n[1])[0];

  // Fotografia do cliente no dia t: só usa o que já se sabia naquele dia.
  const pagoAte = (x, t) => x.atraso !== null && x.venc + x.atraso <= t;
  const atrasoEm = (x, t) => pagoAte(x, t) ? Math.max(0, x.atraso) : Math.max(0, t - x.venc);
  function foto(cli, t) {
    let vv = 0; let va = 0; let maior = 0; let aberto = 0; let vencido = 0; let r3 = 0; let a3 = 0; let n = 0;
    for (const x of cli.titulos) {
      if (x.emissao > t) break;
      n++;
      const pg = pagoAte(x, t); const at = atrasoEm(x, t);
      if (!pg) { maior = Math.max(maior, at); if (at <= BAIXA) { aberto += x.valor; if (at > 0) vencido += x.valor; } }
      if (x.venc <= t && x.venc > t - 180) { vv += x.valor; va += x.valor * Math.min(at, 90); }
      if (x.emissao > t - 90) r3 += x.valor; else if (x.emissao > t - 180) a3 += x.valor;
    }
    const uso = aberto / cli.limite; const meses = (t - cli.ini) / 30.4; const ritmo = a3 ? r3 / a3 - 1 : 0;
    const bruto = [vv ? va / vv : 0, maior, uso * 100, meses, ritmo * 100];
    return { n, aberto, vencido, maior, uso, bruto, x: [bruto[0] / 30, Math.min(maior, 60) / 30, lim(uso, 0, 1.5), Math.log(1 + Math.max(0, meses)), lim(ritmo, -1, 1.5)], cobranca: maior >= DEFAULT };
  }
  // 1 se algum título que venceu nos 90 dias seguintes passou de 60 dias de atraso.
  // E se o cliente pagasse hoje tudo o que está vencido?
  const seQuitar = (P, c) => { const f = foto({ ...c, titulos: c.titulos.map((x) => x.venc < P.ref && x.atraso === null ? { ...x, atraso: P.ref - x.venc } : x) }, P.ref); return prob(P.modelo, f.x); };
  const PESO = { A: 1.5, B: 1.2, C: 1, D: 0.6, Cobrança: 0 };
  // Limite sugerido: compra média mensal de 6 meses, vezes os meses de prazo mais um, vezes o peso da nota.
  function limiteSugerido(P, c) { const l = c.titulos.filter((x) => x.emissao > P.ref - 182); if (!l.length) return 0; const prazo = soma(l, (x) => x.prazo) / l.length; return Math.round(soma(l, (x) => x.valor) / 6 * (prazo / 30 + 1) * PESO[c.r.nota] / 1000) * 1000; }
  const alvo = (cli, t) => Number(cli.titulos.some((x) => x.emissao <= t + JANELA && x.venc > t && x.venc <= t + JANELA && (x.atraso === null || x.atraso >= DEFAULT)));

  const vence = (cli, t) => cli.titulos.some((x) => x.venc > t && x.venc <= t + JANELA);

  // Regressão logística por Newton, com variáveis padronizadas e penalização leve.
  function ajustar(am) {
    const p = am[0].x.length; const m = Array.from({ length: p }, (_, j) => soma(am, (a) => a.x[j]) / am.length); const d = m.map((mj, j) => Math.sqrt(soma(am, (a) => (a.x[j] - mj) ** 2) / am.length) || 1);
    const Z = am.map((a) => [1, ...a.x.map((v, j) => (v - m[j]) / d[j])]); let w = Array(p + 1).fill(0);
    for (let it = 0; it < 25; it++) {
      const A = Array.from({ length: p + 1 }, (_, a) => [...Array(p + 1).fill(0).map((__, b) => (a === b && a ? 1 : 0)), a ? -w[a] : 0]);
      Z.forEach((z, i) => { const q = 1 / (1 + Math.exp(-soma(z.map((v, j) => v * w[j])))); const k = q * (1 - q); for (let a = 0; a <= p; a++) { for (let b = 0; b <= p; b++) A[a][b] += k * z[a] * z[b]; A[a][p + 1] += (am[i].y - q) * z[a]; } });
      for (let a = 0; a <= p; a++) { let r = a; for (let i = a + 1; i <= p; i++) if (Math.abs(A[i][a]) > Math.abs(A[r][a])) r = i; [A[a], A[r]] = [A[r], A[a]]; for (let i = 0; i <= p; i++) if (i !== a) { const f = A[i][a] / A[a][a]; for (let b = a; b <= p + 1; b++) A[i][b] -= f * A[a][b]; } }
      const passo = A.map((l, a) => l[p + 1] / l[a]); w = w.map((v, j) => v + passo[j]); if (Math.max(...passo.map(Math.abs)) < 1e-8) break;
    }
    return { m, d, w };
  }
  const partes = (mod, x) => x.map((v, j) => (v - mod.m[j]) / mod.d[j] * mod.w[j + 1]);
  const prob = (mod, x) => 1 / (1 + Math.exp(-(mod.w[0] + soma(partes(mod, x)))));
  function auc(l) { const o = [...l].sort((a, b) => a.p - b.p); let r = 0; let i = 0; while (i < o.length) { let j = i; while (j < o.length && o[j].p === o[i].p) j++; for (let k = i; k < j; k++) if (o[k].y) r += (i + j + 1) / 2; i = j; } const pos = soma(l, (x) => x.y); const neg = l.length - pos; return (r - pos * (pos + 1) / 2) / (pos * neg); }
  function ks(l) { const o = [...l].sort((a, b) => b.p - a.p); const pos = soma(l, (x) => x.y); const neg = l.length - pos; let a = 0; let b = 0; let m = 0; for (const x of o) { if (x.y) a++; else b++; m = Math.max(m, a / pos - b / neg); } return m; }

  function preparar(base) {
    const ref = base.ref;
    const clientes = base.clientes.map((c, i) => ({ ...c, i, titulos: [] }));
    base.titulos.forEach(([c, emissao, prazo, valor, atraso], i) => clientes[c].titulos.push({ i, c, emissao, venc: emissao + prazo, prazo, valor, atraso }));
    const mesFim = []; for (let a = 2024, m = 1; ; m++) { const d = Math.round((Date.UTC(a, m, 0) - Date.UTC(2024, 0, 1)) / 864e5); if (d > ref) break; mesFim.push(d); }
    const amostra = (ts) => ts.flatMap((t) => clientes.filter((c) => c.ini <= t - 60).map((c) => ({ c, t, f: foto(c, t) })).filter((a) => a.f.n && !a.f.cobranca && vence(a.c, a.t)).map((a) => ({ ...a, x: a.f.x, y: alvo(a.c, a.t) })));
    // Treino até jul/2025 e teste de jan a jun/2026. O intervalo entre eles evita que o resultado do treino invada o período de teste.
    const treino = amostra(mesFim.slice(6, 19)); const teste = amostra(mesFim.slice(24, 30));
    const modelo = ajustar(treino); for (const l of [treino, teste]) for (const a of l) a.p = prob(modelo, a.x);
    const memo = new Map();
    // Risco do cliente no dia t. Quem já passou de 60 dias está em cobrança e não recebe nota.
    const risco = (c, t) => { const k = c.i * 1e5 + t; if (!memo.has(k)) { const f = foto(c, t); const p = f.cobranca ? 1 : prob(modelo, f.x); memo.set(k, { ...f, p, nota: f.cobranca ? 'Cobrança' : nota(p), partes: partes(modelo, f.x) }); } return memo.get(k); };
    for (const c of clientes) { c.r = risco(c, ref); c.hist = mesFim.slice(-12).map((t) => t >= c.ini ? risco(c, t).p : null); }
    const todos = clientes.flatMap((c) => c.titulos);
    // Perda dado o atraso: do valor que passou de 60 dias e já tem 180 dias de vencido, quanto não foi pago até lá.
    const maduros = todos.filter((x) => x.venc + 180 <= ref && (x.atraso === null || x.atraso >= DEFAULT));
    const lgd = soma(maduros.filter((x) => x.atraso === null || x.atraso > 180), (x) => x.valor) / soma(maduros, (x) => x.valor);
    for (const c of clientes) c.perda = c.r.p * c.r.aberto * lgd;
    return { ref, clientes, titulos: todos, mesFim, modelo, treino, teste, risco, lgd };
  }

  // Curva de pagamento por nota (Kaplan-Meier): chance de o título continuar em aberto depois de k dias do vencimento, de −5 a 180.
  const K0 = -5; const K1 = 180;
  const grupo = (n) => n;
  function curvas(P, t) {
    const S = {};
    for (const g of ['A', 'B', 'C', 'D', 'Cobrança']) S[g] = { ev: new Float64Array(K1 - K0 + 2), ri: new Float64Array(K1 - K0 + 2), n: 0 };
    for (const c of P.clientes) { if (c.ini > t) continue; const s = S[grupo(P.risco(c, t).nota)]; for (const x of c.titulos) { if (x.emissao > t || x.venc < t - 365) continue; const pg = pagoAte(x, t); const fim = Math.min(K1 + 1, pg ? Math.max(K0, x.atraso) : t - x.venc); if (fim < K0) continue; s.n++; for (let k = K0; k <= Math.min(fim, K1); k++) s.ri[k - K0]++; if (pg && fim <= K1) s.ev[fim - K0]++; } }
    for (const s of Object.values(S)) { let v = 1; s.s = Array.from(s.ri, (r, i) => { if (i <= K1 - K0 && r) v *= 1 - s.ev[i] / r; return v; }); }
    return S;
  }
  const emAberto = (s, k) => k < K0 ? 1 : s.s[Math.min(k, K1) - K0];
  // Recebimento esperado dos títulos em aberto no dia t, por semana à frente.
  function receber(P, t, semanas, filtro = () => true, S = curvas(P, t)) {
    const esperado = Array(semanas).fill(0); const contrato = Array(semanas).fill(0); const real = Array(semanas).fill(0); let aberto = 0;
    for (const c of P.clientes) { if (c.ini > t || !filtro(c)) continue; const s = S[P.risco(c, t).nota]; for (const x of c.titulos) { if (x.emissao > t) break; if (pagoAte(x, t) || t - x.venc > BAIXA) continue; aberto += x.valor; const base = emAberto(s, t - x.venc) || 1; for (let w = 0; w < semanas; w++) { const a = t + w * 7; const b = a + 7; esperado[w] += x.valor * Math.max(0, emAberto(s, a - x.venc) - emAberto(s, b - x.venc)) / base; if (x.venc > a && x.venc <= b) contrato[w] += x.valor; if (x.atraso !== null && x.venc + x.atraso > a && x.venc + x.atraso <= b) real[w] += x.valor; } } }
    return { esperado, contrato, real, aberto };
  }
  // Safra: do valor vendido no trimestre, quanto está em aberto com mais de 30 dias de atraso, por mês depois da venda. Sobe com os atrasos e desce com a recuperação.
  function safras(P, filtro = () => true, corte = 30, idade = 12) {
    const tri = []; for (let i = 0; i + 2 < P.mesFim.length + 2; i += 3) { const meses = [i, i + 1, i + 2].filter((m) => m < P.mesFim.length); if (meses.length) tri.push(meses); }
    return tri.map((meses, q) => { const tot = Array(idade + 1).fill(0); const ruim = Array(idade + 1).fill(0); const fimMes = P.mesFim[meses.at(-1)];
      for (const x of P.titulos) { const m = P.mesFim.findIndex((d) => x.emissao <= d); if (!meses.includes(m) || !filtro(P.clientes[x.c])) continue; const at = x.atraso === null ? 1e9 : x.atraso; for (let k = 0; k <= idade; k++) { tot[k] += x.valor; const d = x.emissao + k * 30.4; if (d - x.venc > corte && x.venc + at > d) ruim[k] += x.valor; } }
      const max = Math.floor((P.ref - fimMes) / 30.4); return { nome: `${q % 4 + 1}º tri/${24 + Math.floor(q / 4)}`, valor: tot[0], v: tot.map((t, k) => k <= max && t ? ruim[k] / t : null) }; });
  }
  // Migração: de uma faixa de atraso no fim de um mês para a faixa do mês seguinte, em valor.
  const FAIXAS = ['Em dia', '1 a 30', '31 a 60', '61 a 90', 'Mais de 90'];
  const faixa = (d) => d <= 0 ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : d <= 90 ? 3 : 4;
  function migracao(P, filtro = () => true, meses = 6) {
    const M = FAIXAS.map(() => Array(6).fill(0));
    for (let i = P.mesFim.length - meses; i < P.mesFim.length; i++) { const [a, b] = [P.mesFim[i - 1], P.mesFim[i]]; for (const x of P.titulos) if (x.emissao <= a && !pagoAte(x, a) && b - x.venc <= BAIXA && filtro(P.clientes[x.c])) M[faixa(a - x.venc)][pagoAte(x, b) ? 5 : faixa(b - x.venc)] += x.valor; }
    return M.map((l) => { const t = soma(l); return l.map((v) => t ? v / t : 0); });
  }
  function carteira(P, t, filtro = () => true) { const f = Array(5).fill(0); for (const x of P.titulos) if (x.emissao <= t && !pagoAte(x, t) && t - x.venc <= BAIXA && filtro(P.clientes[x.c])) f[faixa(t - x.venc)] += x.valor; return f; }
  // Caminho do dinheiro: dos títulos que venceram entre 18 e 6 meses atrás, em que momento cada parte foi paga.
  function caminho(P, filtro = () => true) {
    const v = Array(5).fill(0); let nao = 0; const q = Array.from({ length: 6 }, () => ({ n: 0, c: new Set() })); const abertos = [];
    for (const x of P.titulos) if (x.venc > P.ref - 540 && x.venc <= P.ref - 180 && filtro(P.clientes[x.c])) { const i = x.atraso === null ? 5 : faixa(x.atraso); if (i === 5) { nao += x.valor; abertos.push(x); } else v[i] += x.valor; q[i].n++; q[i].c.add(x.c); }
    return { v, nao, total: soma(v) + nao, titulos: q.map((k) => k.n), clientes: q.map((k) => k.c.size), todos: new Set(q.flatMap((k) => [...k.c])).size, abertos };
  }
  // Reprise da política nas vendas de jan/2026 em diante (fora do treino do modelo) que já venceram há mais de 90 dias, com a nota que o cliente tinha no mês anterior.
  function vendasMaduras(P, filtro = () => true) {
    return P.titulos.filter((x) => x.emissao > P.mesFim[23] && x.venc + 90 <= P.ref && filtro(P.clientes[x.c])).map((x) => { const c = P.clientes[x.c]; const m = P.mesFim.findIndex((d) => x.emissao <= d); return { x, p: P.risco(c, P.mesFim[m - 1]).p, perda: x.atraso === null ? x.valor : 0 }; });
  }
  function politica(vendas, { corte, margem, parcela }) {
    let venda = 0; let perda = 0; let recusado = 0; let evitada = 0; let n = 0;
    for (const v of vendas) { const fica = v.p > corte ? parcela : 1; venda += v.x.valor * fica; perda += v.perda * fica; if (fica < 1) { n++; recusado += v.x.valor * (1 - fica); evitada += v.perda * (1 - fica); } }
    // Título não pago perde o custo da venda, não a margem que nunca entrou.
    return { venda, perda, recusado, evitada, n, resultado: venda * margem - perda };
  }
  raiz.Credito = { seQuitar, limiteSugerido, PESO, preparar, foto, alvo, prob, auc, ks, nota, NOTAS, VARS, curvas, emAberto, receber, safras, caminho, migracao, FAIXAS, faixa, carteira, vendasMaduras, politica, pagoAte, atrasoEm, soma, DEFAULT, JANELA, BAIXA };
})(typeof window === 'undefined' ? globalThis : window);
