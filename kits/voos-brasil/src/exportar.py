"""Exporta as consultas do painel para o site, a partir de uma execução local.

    python src/exportar.py --local .dados --destino ../../public/projects/voos-brasil/demo/dados
"""
import argparse
import datetime
import decimal
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "app"))
from consultas import CONSULTAS, VOOS_DO_DIA  # noqa: E402


def simples(valor):
    if isinstance(valor, decimal.Decimal):
        valor = float(valor)
    if isinstance(valor, float):
        return round(valor, 4)
    return valor.isoformat() if isinstance(valor, (datetime.date, datetime.datetime)) else valor


def ler(spark, texto):
    dados = spark.sql(texto)
    return {"colunas": dados.columns, "linhas": [[simples(v) for v in linha] for linha in dados.collect()]}


def exportar(spark, destino):
    destino = Path(destino)
    (destino / "voos").mkdir(parents=True, exist_ok=True)
    painel = {nome: ler(spark, texto) for nome, texto in CONSULTAS.items()}
    gravar(destino / "painel.json", painel)
    for dia, *_ in painel["dias_previstos"]["linhas"]:
        gravar(destino / "voos" / f"{dia}.json", ler(spark, VOOS_DO_DIA.format(dia=dia)))


def gravar_sql():
    """Copia as consultas de sql/ para o painel, que mostra cada uma em Ver SQL."""
    textos = {str(a.relative_to(RAIZ / "sql").with_suffix("")): a.read_text(encoding="utf-8") for a in sorted((RAIZ / "sql").glob("*/*.sql"))}
    gravar(RAIZ / "app/estatico/sql.json", textos)


def gravar(arquivo, conteudo):
    arquivo.write_text(json.dumps(conteudo, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    from pipeline import preparar_sessao, sessao_local

    parser = argparse.ArgumentParser()
    parser.add_argument("--local", required=True, metavar="PASTA")
    parser.add_argument("--destino", required=True)
    parser.add_argument("--esquema", default="voos_brasil")
    args = parser.parse_args()
    gravar_sql()
    sessao = sessao_local(args.local)
    preparar_sessao(sessao, None, args.esquema, local=True)
    exportar(sessao, args.destino)
