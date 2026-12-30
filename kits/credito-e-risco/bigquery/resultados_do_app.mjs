// Grava em resultados/ os números calculados pelo aplicativo, para comparar com o SQL.
import fs from 'node:fs';
import vm from 'node:vm';
const demo = new URL('../../../public/projects/credito-e-risco/demo/', import.meta.url);
globalThis.window = globalThis;
for (const f of ['dados.js', 'modelo.js']) vm.runInThisContext(fs.readFileSync(new URL(f, demo), 'utf8'));
const C = globalThis.Credito; const P = C.preparar(globalThis.BASE);
const dia = (n) => new Date(Date.UTC(2024, 0, 1 + n)).toISOString().slice(0, 10);
const gravar = (nome, cab, linhas) => fs.writeFileSync(new URL(`resultados/${nome}.csv`, import.meta.url), [cab, ...linhas.map((l) => l.join(','))].join('\n') + '\n');
const c = C.caminho(P);
gravar('caminho_do_dinheiro', 'ordem,titulos,clientes,valor,percentual', [...c.v, c.nao].map((v, i) => [i + 1, c.titulos[i], c.clientes[i], v.toFixed(2), (v / c.total * 100).toFixed(1)]));
gravar('carteira_mensal', 'mes,em_dia,de_1_a_30,de_31_a_60,de_61_a_90,mais_de_90', P.mesFim.map((t) => [dia(t), ...C.carteira(P, t).map((v) => v.toFixed(2))]));
gravar('safras', 'trimestre,meses_depois,percentual', C.safras(P).flatMap((s, q) => s.v.map((v, k) => [`${2024 + Math.floor(q / 4)}-${String(q % 4 * 3 + 1).padStart(2, '0')}-01`, k, v]).filter((l) => l[2] !== null).map(([t, k, v]) => [t, k, (v * 100).toFixed(2)])));
