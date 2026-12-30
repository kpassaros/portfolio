"""Carga mensal dos voos do Brasil (ANAC, Voo Regular Ativo). As regras de negócio ficam em sql/.

    python src/pipeline.py --local .dados --meses 2025-12..2026-10
    python src/pipeline.py --local .dados                # último mês carregado (correções) e o seguinte

Cada lote passa pelas regras de qualidade antes de entrar na prata. Reprovado, nada publicado muda.
"""
import argparse
import csv
import re
import shutil
import urllib.parse
import urllib.request
from pathlib import Path

ETAPAS = ["bronze", "prata", "qualidade", "publicar", "ouro"]
COLUNAS = ["empresa", "numero_voo", "di", "tipo_linha", "origem", "destino", "partida_prevista", "partida_real",
           "chegada_prevista", "chegada_real", "situacao", "justificativa"]
CABECALHO = ["ICAO Empresa Aérea", "Número Voo", "Código Autorização (DI)", "Código Tipo Linha", "ICAO Aeródromo Origem",
             "ICAO Aeródromo Destino", "Partida Prevista", "Partida Real", "Chegada Prevista", "Chegada Real",
             "Situação Voo", "Código Justificativa"]
NOMES_MES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro",
             "Novembro", "Dezembro"]
SERVIDOR = "https://sistemas.anac.gov.br/dadosabertos/"


class QualidadeReprovada(Exception):
    pass


class ArquivoInvalido(Exception):
    pass


def sessao_local(pasta):
    from delta import configure_spark_with_delta_pip
    from pyspark.sql import SparkSession

    pasta = Path(pasta).resolve()
    construtor = (
        SparkSession.builder.master("local[*]")
        .appName("voos-brasil")
        .config("spark.sql.extensions", "io.delta.sql.DeltaSparkSessionExtension")
        .config("spark.sql.catalog.spark_catalog", "org.apache.spark.sql.delta.catalog.DeltaCatalog")
        # No Databricks, Delta já é o formato padrão das tabelas.
        .config("spark.sql.sources.default", "delta")
        .config("spark.sql.warehouse.dir", str(pasta / "warehouse"))
        .config("spark.sql.shuffle.partitions", "4")
        .config("spark.databricks.delta.snapshotPartitions", "2")
        .config("spark.driver.memory", "3g")
        .config("spark.driver.extraJavaOptions", f"-Dderby.system.home={pasta}")
        .config("spark.ui.enabled", "false")
        # O catálogo em disco permite rodar uma etapa por vez, como no job.
        .config("spark.sql.catalogImplementation", "hive")
        .config("javax.jdo.option.ConnectionURL", f"jdbc:derby:;databaseName={pasta / 'metastore'};create=true")
    )
    return configure_spark_with_delta_pip(construtor).getOrCreate()


def preparar_sessao(spark, catalogo, esquema, local=False):
    if not local:
        spark.sql(f"USE CATALOG `{catalogo}`")
    # As datas da ANAC estão em horário de Brasília, sem fuso. A sessão em UTC evita qualquer conversão.
    spark.conf.set("spark.sql.session.timeZone", "UTC")
    spark.sql(f"CREATE SCHEMA IF NOT EXISTS `{esquema}`")
    spark.sql(f"USE SCHEMA `{esquema}`")
    if not local:
        spark.sql("CREATE VOLUME IF NOT EXISTS entrada")


# --- Meses e arquivos ---------------------------------------------------------------------------

def somar_meses(mes, n):
    ano, m = map(int, mes.split("-"))
    total = ano * 12 + m - 1 + n
    return f"{total // 12}-{total % 12 + 1:02d}"


def arquivos_na_entrada(pasta):
    """Mapeia mês e caminho. O nome original da ANAC não tem zero à esquerda: VRA_20261.csv é janeiro."""
    achados = {}
    for arquivo in sorted(Path(pasta).glob("*.csv")):
        nome = re.search(r"VRA_(\d{4})_?(\d{1,2})(?!\d)", arquivo.name)
        if nome and 1 <= int(nome[2]) <= 12:
            achados[f"{nome[1]}-{int(nome[2]):02d}"] = arquivo
    return achados


def baixar(mes, pasta):
    """Tenta buscar o mês na ANAC. Devolve None se o arquivo não existe ou o endereço está bloqueado."""
    ano, m = map(int, mes.split("-"))
    caminho = f"Voos e operações aéreas/Voo Regular Ativo (VRA)/{ano}/{m:02d} - {NOMES_MES[m - 1]}/"
    for nome in dict.fromkeys([f"VRA_{ano}{m}.csv", f"VRA_{ano}{m:02d}.csv"]):
        destino = Path(pasta) / f"VRA_{ano}{m:02d}.csv"
        parcial = destino.with_suffix(".parcial")
        try:
            with urllib.request.urlopen(SERVIDOR + urllib.parse.quote(caminho + nome), timeout=60) as resposta, open(parcial, "wb") as saida:
                shutil.copyfileobj(resposta, saida)
            data_publicacao(parcial)
        except (OSError, ArquivoInvalido) as erro:
            print(f"  {mes}: não deu para baixar {nome} ({erro})")
            parcial.unlink(missing_ok=True)
            continue
        shutil.copyfile(parcial, destino)
        parcial.unlink()
        return destino
    return None


def data_publicacao(arquivo):
    """Confere o cabeçalho e devolve a data 'Atualizado em' da ANAC, quando existe."""
    with open(arquivo, encoding="utf-8-sig", newline="") as f:
        primeira = f.readline().strip()
        publicado = re.fullmatch(r'"?Atualizado em: (\d{4}-\d{2}-\d{2})"?;*', primeira)
        linha = f.readline() if publicado else primeira
    colunas = next(csv.reader([linha.strip()], delimiter=";"), [])
    if colunas != CABECALHO:
        raise ArquivoInvalido(f"{Path(arquivo).name}: cabeçalho diferente do esperado: {colunas[:12]}")
    return publicado[1] if publicado else None


def escolher_meses(spark, pedido, entrada):
    if pedido != "automatico":
        if not re.fullmatch(r"\d{4}-\d{2}(\.\.\d{4}-\d{2})?", pedido):
            raise ValueError(f"Mês inválido: {pedido}")
        mes, _, fim = pedido.partition("..")
        meses = []
        while mes <= (fim or pedido):
            meses.append(mes)
            mes = somar_meses(mes, 1)
        return meses
    ultimo = None
    if spark.catalog.tableExists("controle_cargas"):
        ultimo = spark.sql("SELECT max(mes) AS mes FROM controle_cargas").first().mes
    if ultimo:
        # A ANAC republica o mês com correções; por isso o último volta a ser lido.
        return [ultimo, somar_meses(ultimo, 1)]
    return sorted(arquivos_na_entrada(entrada))


# --- Etapas -------------------------------------------------------------------------------------

def carregar_cadastros(spark, raiz):
    import airportsdata

    companhias = list(csv.DictReader(open(raiz / "cadastros/companhias.csv", encoding="utf-8")))
    spark.createDataFrame([(c["companhia"], c["nome"]) for c in companhias], "companhia STRING, nome STRING") \
        .write.mode("overwrite").saveAsTable("bronze_companhias")
    aeroportos = [(a["icao"], a["iata"], a["name"], a["city"], a["subd"], a["country"], float(a["lat"]), float(a["lon"]))
                  for a in airportsdata.load("ICAO").values()]
    spark.createDataFrame(aeroportos, "aeroporto STRING, iata STRING, nome STRING, cidade STRING, estado STRING, pais STRING, latitude DOUBLE, longitude DOUBLE") \
        .write.mode("overwrite").saveAsTable("bronze_aeroportos")


def bronze(spark, raiz, entrada, pedido, baixar_arquivos=True):
    """Guarda cada mês como veio: tudo em texto, com arquivo, data de publicação e horário da carga."""
    meses = escolher_meses(spark, pedido, entrada)
    lote = {}
    for mes in meses:
        # Primeiro a ANAC, que pode ter republicado o mês; depois o arquivo que já está na pasta.
        arquivo = (baixar(mes, entrada) if baixar_arquivos else None) or arquivos_na_entrada(entrada).get(mes)
        if arquivo:
            lote[mes] = arquivo
        else:
            print(f"  {mes}: sem arquivo, fica para a próxima execução")
    print("lote:", ", ".join(lote) or "nenhum mês disponível")
    spark.createDataFrame([(mes,) for mes in lote], "mes STRING").write.mode("overwrite").saveAsTable("lote_meses")
    if not lote:
        return
    carregar_cadastros(spark, raiz)
    esquema = ", ".join(f"{coluna} STRING" for coluna in COLUNAS)
    partes = None
    for mes, arquivo in lote.items():
        publicado = data_publicacao(arquivo)
        parte = spark.read.schema(esquema).option("sep", ";").csv(str(arquivo)).where(
            # Fora: a linha "Atualizado em" (uma coluna só) e o cabeçalho.
            "numero_voo IS NOT NULL AND numero_voo <> 'Número Voo'"
        ).selectExpr("*", f"'{mes}' AS _mes", f"'{arquivo.name}' AS _arquivo",
                     f"CAST({repr(publicado) if publicado else 'NULL'} AS DATE) AS _publicado_em",
                     "current_timestamp() AS _carregado_em")
        partes = parte if partes is None else partes.unionByName(parte)
    escrita = partes.write.mode("overwrite")
    if spark.catalog.tableExists("bronze_voos"):
        # Recarregar um mês troca só as linhas dele.
        lista = ", ".join(f"'{mes}'" for mes in lote)
        escrita = escrita.option("replaceWhere", f"_mes IN ({lista})")
    escrita.saveAsTable("bronze_voos")


def executar_sql(spark, pasta):
    for arquivo in sorted(Path(pasta).glob("*.sql")):
        print(f"  {arquivo.name}")
        spark.sql(arquivo.read_text(encoding="utf-8"))


def qualidade(spark, raiz):
    executar_sql(spark, raiz / "sql/qualidade")
    regras = spark.table("qualidade_lote").orderBy("regra").collect()
    for r in regras:
        print(f"  [{r.situacao}] {r.regra}: {r.linhas_afetadas} de {r.linhas_avaliadas}")
    reprovadas = [r.regra for r in regras if r.situacao == "REPROVADA"]
    if reprovadas:
        raise QualidadeReprovada(", ".join(reprovadas))


def rodar(spark, raiz, entrada, etapa="tudo", meses="automatico", baixar_arquivos=True):
    for nome in ETAPAS if etapa == "tudo" else [etapa]:
        print(nome)
        if nome == "bronze":
            bronze(spark, raiz, entrada, meses, baixar_arquivos)
        elif spark.table("lote_meses").count() == 0:
            print("  nada a fazer")
        elif nome == "qualidade":
            qualidade(spark, raiz)
        else:
            executar_sql(spark, raiz / "sql" / nome)


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("--etapa", choices=[*ETAPAS, "tudo"], default="tudo")
    parser.add_argument("--meses", default="automatico", help="automatico, 2026-11 ou 2025-12..2026-11")
    parser.add_argument("--raiz", help="Pasta do kit; o job do Databricks informa o caminho publicado")
    parser.add_argument("--catalogo", default="workspace")
    parser.add_argument("--esquema", default="voos_brasil")
    parser.add_argument("--local", metavar="PASTA", help="Roda em Spark local; os CSVs ficam em PASTA/entrada")
    args = parser.parse_args(argv)

    raiz = Path(args.raiz) if args.raiz else Path(__file__).resolve().parent.parent
    if args.local:
        spark = sessao_local(args.local)
        entrada = Path(args.local).resolve() / "entrada"
        entrada.mkdir(parents=True, exist_ok=True)
    else:
        from pyspark.sql import SparkSession

        spark = SparkSession.builder.getOrCreate()
        entrada = Path(f"/Volumes/{args.catalogo}/{args.esquema}/entrada")
    preparar_sessao(spark, args.catalogo, args.esquema, bool(args.local))
    rodar(spark, raiz, entrada, args.etapa, args.meses, baixar_arquivos=not args.local)


if __name__ == "__main__":
    main()
