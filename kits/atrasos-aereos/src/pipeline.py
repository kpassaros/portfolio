"""Executa as etapas do pipeline. As regras de negócio ficam nos arquivos de sql/.

No Databricks, cada etapa é uma tarefa do job (databricks.yml). Fora dele, o mesmo
código roda em Spark local com Delta Lake:

    python src/pipeline.py --etapa tudo --local .dados
"""
import argparse
import importlib.util
import io
import shutil
import zipfile
from pathlib import Path

FONTES = ["voos", "clima", "aeronaves", "aeroportos", "companhias"]
ARQUIVOS = {
    "voos": "flights.csv.zip",
    "clima": "weather.csv",
    "aeronaves": "planes.csv",
    "aeroportos": "airports.csv",
    "companhias": "airlines.csv",
}


class QualidadeReprovada(Exception):
    pass


def sessao_local(pasta):
    from delta import configure_spark_with_delta_pip
    from pyspark.sql import SparkSession

    pasta = Path(pasta).resolve()
    construtor = (
        SparkSession.builder.master("local[*]")
        .appName("atrasos-aereos")
        .config("spark.sql.extensions", "io.delta.sql.DeltaSparkSessionExtension")
        .config("spark.sql.catalog.spark_catalog", "org.apache.spark.sql.delta.catalog.DeltaCatalog")
        # No Databricks, Delta já é o formato padrão das tabelas.
        .config("spark.sql.sources.default", "delta")
        .config("spark.sql.warehouse.dir", str(pasta / "warehouse"))
        .config("spark.sql.shuffle.partitions", "4")
        .config("spark.databricks.delta.snapshotPartitions", "2")
        .config("spark.driver.extraJavaOptions", f"-Dderby.system.home={pasta}")
        .config("spark.ui.enabled", "false")
        # O catálogo em disco permite rodar uma etapa por vez, como no job.
        .config("spark.sql.catalogImplementation", "hive")
        .config("javax.jdo.option.ConnectionURL", f"jdbc:derby:;databaseName={pasta / 'metastore'};create=true")
    )
    return configure_spark_with_delta_pip(construtor).getOrCreate()


def copiar_fontes(destino):
    """Copia os CSVs do pacote nycflights13 sem importá-lo (o import carrega tudo em pandas)."""
    pacote = Path(importlib.util.find_spec("nycflights13").submodule_search_locations[0]) / "data"
    destino = Path(destino)
    destino.mkdir(parents=True, exist_ok=True)
    for fonte, arquivo in ARQUIVOS.items():
        origem = pacote / arquivo
        if arquivo.endswith(".zip"):
            with zipfile.ZipFile(origem) as z, z.open("flights.csv") as entrada, open(destino / f"{fonte}.csv", "wb") as saida:
                shutil.copyfileobj(io.BufferedReader(entrada), saida)
        else:
            shutil.copyfile(origem, destino / f"{fonte}.csv")


def bronze(spark, pasta):
    """Guarda cada fonte como veio: tudo em texto, com a origem e o horário da carga."""
    for fonte in FONTES:
        spark.read.option("header", True).csv(f"{pasta}/{fonte}.csv").selectExpr(
            "*", f"'{fonte}.csv' AS _arquivo", "current_timestamp() AS _carregado_em"
        ).write.mode("overwrite").option("overwriteSchema", True).saveAsTable(f"bronze_{fonte}")


def executar_sql(spark, pasta):
    for arquivo in sorted(Path(pasta).glob("*.sql")):
        print(f"  {arquivo.name}")
        spark.sql(arquivo.read_text(encoding="utf-8"))


def qualidade(spark, raiz):
    executar_sql(spark, raiz / "sql/qualidade")
    regras = spark.table("qualidade_regras").orderBy("regra").collect()
    for r in regras:
        print(f"  [{r.situacao}] {r.regra}: {r.linhas_afetadas} de {r.linhas_avaliadas}")
    reprovadas = [r.regra for r in regras if r.situacao == "REPROVADA"]
    if reprovadas:
        raise QualidadeReprovada(", ".join(reprovadas))


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("--etapa", choices=["bronze", "prata", "qualidade", "ouro", "tudo"], default="tudo")
    parser.add_argument("--raiz", help="Pasta do kit; o job do Databricks informa o caminho publicado")
    parser.add_argument("--catalogo", default="workspace")
    parser.add_argument("--esquema", default="atrasos_aereos")
    parser.add_argument("--local", metavar="PASTA", help="Roda em Spark local e grava nesta pasta")
    args = parser.parse_args(argv)

    raiz = Path(args.raiz) if args.raiz else Path(__file__).resolve().parent.parent
    if args.local:
        spark = sessao_local(args.local)
        entrada = str(Path(args.local).resolve() / "entrada")
    else:
        from pyspark.sql import SparkSession

        spark = SparkSession.builder.getOrCreate()
        spark.sql(f"USE CATALOG `{args.catalogo}`")
        entrada = f"/Volumes/{args.catalogo}/{args.esquema}/entrada"
    spark.conf.set("spark.sql.session.timeZone", "UTC")
    spark.sql(f"CREATE SCHEMA IF NOT EXISTS `{args.esquema}`")
    spark.sql(f"USE SCHEMA `{args.esquema}`")

    etapas = ["bronze", "prata", "qualidade", "ouro"] if args.etapa == "tudo" else [args.etapa]
    for etapa in etapas:
        print(etapa)
        if etapa == "bronze":
            if not args.local:
                spark.sql("CREATE VOLUME IF NOT EXISTS entrada")
            copiar_fontes(entrada)
            bronze(spark, entrada)
        elif etapa == "qualidade":
            qualidade(spark, raiz)
        else:
            executar_sql(spark, raiz / "sql" / etapa)


if __name__ == "__main__":
    main()
