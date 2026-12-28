"""Exporta as tabelas pequenas da camada ouro para CSV, depois de uma execução local.

    python src/exportar.py --local .dados
"""
import argparse
import csv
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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--local", required=True, metavar="PASTA")
    parser.add_argument("--esquema", default="atrasos_aereos")
    args = parser.parse_args()

    destino = Path(__file__).resolve().parent.parent / "resultados"
    destino.mkdir(exist_ok=True)
    spark = sessao_local(args.local)
    for tabela, ordem in ORDEM.items():
        dados = spark.table(f"{args.esquema}.{tabela}").orderBy(*ordem)
        with open(destino / f"{tabela}.csv", "w", newline="", encoding="utf-8") as arquivo:
            escrita = csv.writer(arquivo, lineterminator="\n")
            escrita.writerow(dados.columns)
            escrita.writerows(dados.collect())
        print(tabela)


if __name__ == "__main__":
    main()
