"""Transforma a base da demonstração em três arquivos brutos, com os defeitos que um sistema real costuma entregar.
Semente fixa: rodar de novo dá os mesmos arquivos."""
import csv, json, random, re
from datetime import date, timedelta
from pathlib import Path

AQUI = Path(__file__).parent
BASE = json.loads(re.search(r'window\.BASE = (.*);', (AQUI / '../../../public/projects/credito-e-risco/demo/dados.js').read_text(encoding='utf-8')).group(1))
rng = random.Random(2611)
INICIO = date.fromisoformat(BASE['inicio'])
dia = lambda n: INICIO + timedelta(days=n)
data = lambda d: d.strftime('%d/%m/%Y') if rng.random() < .03 else d.isoformat()
br = lambda v: f'{v:,.2f}'.replace(',', '#').replace('.', ',').replace('#', '.')
valor = lambda v: br(v) if rng.random() < .03 else f'{v:.2f}'
torto = lambda s: rng.choice([s.upper(), s.lower(), f' {s} ']) if rng.random() < .08 else s
NOVA, VELHA = '2026-12-01 02:00:00', '2026-11-30 02:00:00'

clientes, titulos, pagamentos = [], [], []
for i, c in enumerate(BASE['clientes']):
    cod = f'C{i + 1:03d}'
    clientes.append([cod, c['nome'], torto(c['seg']), torto(c['reg']), dia(c['ini']).isoformat(), c['limite'], NOVA])
    if rng.random() < .08:  # Limite antigo, substituído na carga seguinte.
        clientes.append([cod, c['nome'], c['seg'], c['reg'], dia(c['ini']).isoformat(), round(c['limite'] * .8), VELHA])
for i, (c, emissao, prazo, v, atraso) in enumerate(BASE['titulos']):
    num, venc = f'T{i + 1:05d}', dia(emissao + prazo)
    linha = [num, f'C{c + 1:03d}', data(dia(emissao)), data(venc), valor(v), NOVA]
    titulos.append(linha)
    if rng.random() < .01: titulos.append(list(linha))  # Linha repetida na mesma carga.
    if rng.random() < .005: titulos.append([*linha[:4], f'{v * 1.1:.2f}', VELHA])  # Valor corrigido depois.
    if atraso is not None:
        p = [num, data(venc + timedelta(days=atraso)), valor(v), NOVA]
        pagamentos.append(p)
        if rng.random() < .01: pagamentos.append(list(p))
# Registros sem conserto, que devem parar na tabela de rejeitados.
for k in range(12): titulos.append([f'X{k + 1:03d}', f'C{900 + k}', '2026-03-10', '2026-04-09', '1500.00', NOVA])
for k in range(8): titulos.append([f'X{k + 101:03d}', 'C010', '2026-03-10', '2026-04-09', '0.00', NOVA])
for k in range(6): titulos.append([f'X{k + 201:03d}', 'C011', '2026-04-09', '2026-03-10', '900.00', NOVA])
for k in range(4): titulos.append([f'X{k + 301:03d}', 'C012', '2026-02-31', '2026-03-30', '700.00', NOVA])
for k in range(5): pagamentos.append([f'Z{k + 1:03d}', '2026-05-05', '300.00', NOVA])

for nome, cab, linhas in (
    ('clientes', 'codigo,nome,segmento,regiao,cliente_desde,limite,carga', clientes),
    ('titulos', 'numero,cliente,emissao,vencimento,valor,carga', titulos),
    ('pagamentos', 'titulo,pago_em,valor_pago,carga', pagamentos),
):
    rng.shuffle(linhas)
    with open(AQUI / f'bruto/{nome}.csv', 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f, lineterminator='\n'); w.writerow(cab.split(',')); w.writerows(linhas)
    print(nome, len(linhas))
