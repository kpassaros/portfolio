"""Exporta as tabelas pequenas da camada ouro para CSV, depois de uma execução local.

    python src/exportar.py --local .dados
"""
import argparse
import csv
import io
from pathlib import Path

from pipeline import sessao_local

ORDEM = {
    "qualidade_regras": ["regra"],
    "ouro_atraso_por_hora": ["hora_programada"],
    "ouro_companhia_comparavel": ["posicao_ajustada", "companhia"],
    "ouro_efeito_domino": ["faixa"],
    "ouro_atraso_por_tempo": ["condicao_tempo"],
    "ouro_painel": ["companhia", "origem", "mes", "hora"],
}


def para_csv(spark, tabela):
    dados = spark.table(tabela).orderBy(*ORDEM[tabela.split(".")[-1]])
    texto = io.StringIO()
    escrita = csv.writer(texto, lineterminator="\n")
    escrita.writerow(dados.columns)
    escrita.writerows(dados.collect())
    return texto.getvalue()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--local", required=True, metavar="PASTA")
    parser.add_argument("--esquema", default="atrasos_aereos")
    args = parser.parse_args()

    destino = Path(__file__).resolve().parent.parent / "resultados"
    destino.mkdir(exist_ok=True)
    spark = sessao_local(args.local)
    for tabela in ORDEM:
        (destino / f"{tabela}.csv").write_text(para_csv(spark, f"{args.esquema}.{tabela}"), encoding="utf-8")
        print(tabela)


if __name__ == "__main__":
    main()
