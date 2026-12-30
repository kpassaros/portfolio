"""Roda o SQL do BigQuery localmente, traduzido para DuckDB, e compara cada linha com os números do aplicativo.
Não substitui a execução no BigQuery: garante a regra, não o ambiente."""
import csv
from pathlib import Path
import duckdb, sqlglot

AQUI = Path(__file__).parent
db = duckdb.connect()
db.execute('CREATE SCHEMA credito')
# O tradutor não conhece SAFE.PARSE_DATE, então o teste usa uma função equivalente.
db.execute('CREATE MACRO ler_data(formato, texto) AS CAST(try_strptime(texto, formato) AS DATE)')
for t in ('clientes', 'titulos', 'pagamentos'):
    db.execute(f"CREATE TABLE credito.bronze_{t} AS SELECT * FROM read_csv('{AQUI}/bruto/{t}.csv', all_varchar=true, header=true)")
for f in sorted((AQUI / 'sql').glob('*.sql')):
    for cmd in sqlglot.transpile(f.read_text(encoding='utf-8').replace('SAFE.PARSE_DATE(', 'ler_data('), read='bigquery', write='duckdb'):
        r = db.execute(cmd)
        if f.name.startswith('03'):
            linhas = r.fetchall(); print(*linhas, sep='\n'); assert linhas and all(l[-1] == 'ok' for l in linhas)

def comparar(nome, sql, tolerancia):
    obtido = [[str(x)[:10] if hasattr(x, 'isoformat') else float(x) for x in l] for l in db.execute(sql).fetchall()]
    with open(AQUI / f'resultados/{nome}.csv', encoding='utf-8') as f:
        esperado = [[x if '-' in x[1:] else float(x) for x in l] for l in list(csv.reader(f))[1:]]
    assert len(obtido) == len(esperado), (nome, len(obtido), len(esperado))
    for a, b in zip(obtido, esperado):
        assert all(x == y if isinstance(x, str) else abs(x - y) <= tolerancia for x, y in zip(a, b)), (nome, a, b)
    print(nome, len(obtido), 'linhas iguais')

comparar('caminho_do_dinheiro', 'SELECT ordem, titulos, clientes, valor, percentual FROM credito.ouro_caminho_do_dinheiro ORDER BY 1', .011)
comparar('carteira_mensal', 'SELECT mes, em_dia, de_1_a_30, de_31_a_60, de_61_a_90, mais_de_90 FROM credito.ouro_carteira_mensal ORDER BY 1', .011)
comparar('safras', 'SELECT trimestre, meses_depois, percentual FROM credito.ouro_safras ORDER BY 1, 2', .011)
