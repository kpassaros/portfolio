"""Gera a base fictícia de crédito: clientes, limites e títulos. Semente fixa: rodar de novo dá o mesmo arquivo.
Dia 0 = 01/01/2024. A base fecha em 30/11/2026 (dia 1064)."""
import json, sys
import numpy as np
rng = np.random.default_rng(2611)
REF, NC = 1064, 240
SEG = {'Varejo': .25, 'Distribuição': -.15, 'Indústria': -.35, 'Serviços': .05, 'Construção': .5}
REG = ['Sudeste', 'Sul', 'Nordeste', 'Centro-Oeste', 'Norte']
sig = lambda x: 1 / (1 + np.exp(-x))
clientes, titulos = [], []
for c in range(NC):
    seg = str(rng.choice(list(SEG), p=[.32, .2, .2, .16, .12])); reg = str(rng.choice(REG, p=[.42, .22, .18, .11, .07]))
    ini = 0 if rng.random() < .6 else int(rng.integers(30, 900))
    tam = float(rng.lognormal(9.2, .75)); prazo = int(rng.choice([30, 45, 60], p=[.5, .25, .25])); freq = float(rng.uniform(.55, 1.6))
    limite = max(5000, int(round(tam * freq * (prazo / 30 + 1) * rng.uniform(1.1, 2.6) / 1000) * 1000))
    z = SEG[seg] + float(rng.normal(-.6, 1.0)); saiu = REF + 1
    clientes.append(dict(nome=f'Cliente {c+1:03d}', seg=seg, reg=reg, ini=ini, limite=limite))
    z0 = z
    piora = int(rng.integers(300, 1000)) if rng.random() < .22 else 9999
    for mes in range(ini // 30, REF // 30 + 1):
        z += float(rng.normal(0, .13)) + (.16 if mes * 30 > piora else 0) - .06 * (z - z0)
        macro = .4 * np.exp(-((mes * 30 - 640) / 110) ** 2)
        for _ in range(rng.poisson(freq * (1 - .55 * sig(2 * (z - 1.8))))):
            d = mes * 30 + int(rng.integers(0, 30))
            if d < ini or d > REF or d > saiu: continue
            v = round(tam * float(rng.lognormal(0, .4)), 2); r = z + macro
            u = rng.random(); pdef = .5 * sig(2.6 * (r - 1.2)); ptarde = sig(1.5 * r - .3)
            if u < pdef: a = int(rng.integers(65, 260)) if rng.random() < .42 else None; z += .55
            elif u < pdef + (1 - pdef) * ptarde: a = 1 + int(rng.exponential(4 + 26 * sig(1.7 * (r - .5))))
            else: a = -int(rng.integers(0, 5))
            if a is None and rng.random() < .3: saiu = d + 60
            titulos.append((d, c, prazo, v, a))
titulos.sort(key=lambda x: (x[0], x[1]))
# O que ainda não aconteceu na data da base não pode estar nela: pagamento futuro vira título em aberto.
titulos = [[c, d, p, v, a if a is not None and d + p + a <= REF else None] for d, c, p, v, a in titulos]
open(sys.argv[1], 'w').write('// Dados 100% fictícios, gerados por gerar_base.py. Título: [cliente, dia da emissão, prazo, valor, dias de atraso no pagamento ou null se em aberto].\nwindow.BASE = ' + json.dumps(dict(inicio='2024-01-01', ref=REF, clientes=clientes, titulos=titulos), ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(titulos), 'titulos', sum(t[4] is None for t in titulos), 'abertos')
