"""Testa as regras de sql/ com bases mínimas, em Spark local.

Cada caso monta só as linhas de que precisa e roda os mesmos arquivos usados no job.
"""
import sys
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "src"))
import pipeline  # noqa: E402

COLUNAS = {
    "voos": "year,month,day,dep_time,sched_dep_time,dep_delay,arr_time,sched_arr_time,arr_delay,carrier,flight,tailnum,origin,dest,air_time,distance,hour,minute,time_hour",
    "clima": "origin,year,month,day,hour,temp,dewp,humid,wind_dir,wind_speed,wind_gust,precip,pressure,visib,time_hour",
    "aeronaves": "tailnum,year,type,manufacturer,model,engines,seats,speed,engine",
    "aeroportos": "faa,name,lat,lon,alt,tz,dst,tzone",
    "companhias": "carrier,name",
}


def voo(numero, hora=9, atraso=0, companhia="AA", origem="JFK", destino="LAX", matricula="N1", chegada=0, dia=1):
    """atraso=None cria um voo cancelado; hora é a local, cinco a menos que o UTC em janeiro."""
    partida = "NA" if atraso is None else hora * 100
    atraso = "NA" if atraso is None else atraso
    return f"2013,1,{dia},{partida},{hora * 100},{atraso},NA,1200,{chegada},{companhia},{numero},{matricula},{origem},{destino},NA,100,{hora},0,2013-01-{dia:02d}T{hora + 5:02d}:00:00Z"


def clima(hora=9, vento=5, chuva=0, visibilidade=10, origem="JFK"):
    return f"{origem},2013,1,1,{hora},40,30,50,NA,{vento},NA,{chuva},NA,{visibilidade},2013-01-01T{hora + 5:02d}:00:00Z"


@pytest.fixture(scope="session")
def spark(tmp_path_factory):
    sessao = pipeline.sessao_local(tmp_path_factory.mktemp("spark"))
    sessao.conf.set("spark.sql.session.timeZone", "UTC")
    yield sessao
    sessao.stop()


@pytest.fixture
def rodar(spark, tmp_path):
    def _rodar(voos, tempo=(), ate="ouro"):
        linhas = {
            "voos": voos,
            "clima": tempo or [clima()],
            "aeronaves": ["N1,2000,x,BOEING,737,2,150,NA,x"],
            "aeroportos": ["JFK,Kennedy,40,-73,1,-5,A,x", "LAX,Los Angeles,33,-118,1,-8,A,x"],
            "companhias": ["AA,American", "BB,Beta"],
        }
        for fonte, conteudo in linhas.items():
            (tmp_path / f"{fonte}.csv").write_text("\n".join([COLUNAS[fonte], *conteudo]) + "\n")
        pipeline.bronze(spark, tmp_path)
        pipeline.executar_sql(spark, RAIZ / "sql/prata")
        if ate == "ouro":
            pipeline.qualidade(spark, RAIZ)
            pipeline.executar_sql(spark, RAIZ / "sql/ouro")

    return _rodar


def test_situacao_e_corte_de_15_minutos(spark, rodar):
    rodar([voo(1, atraso=14), voo(2, atraso=15), voo(3, atraso=None, chegada="NA"), voo(4, atraso=20, chegada="NA")], ate="prata")
    linhas = {r.numero_voo: (r.situacao, r.partiu_atrasado) for r in spark.table("prata_voos").collect()}
    assert linhas == {
        1: ("realizado", 0),
        2: ("realizado", 1),
        3: ("cancelado", None),
        4: ("sem chegada registrada", 1),
    }


def test_vento_impossivel_vira_nulo_e_fica_registrado(spark, rodar):
    rodar([voo(1)], [clima(hora=9, vento=1048.36), clima(hora=10, vento="NA"), clima(hora=11, vento=30)])
    ventos = [r.vento_mph for r in spark.table("prata_clima").orderBy("hora_utc").collect()]
    assert ventos == [None, None, 30.0]
    regra = spark.table("qualidade_regras").where("regra LIKE 'C3%'").first()
    assert (regra.linhas_afetadas, regra.situacao) == (1, "AVISO")


@pytest.mark.parametrize("voos, regra", [
    ([voo(1), voo(1)], "V1"),
    ([voo(1, origem="BOS")], "V4"),
    ([voo(1, companhia="ZZ")], "V5"),
])
def test_regra_bloqueante_interrompe_antes_do_ouro(spark, rodar, voos, regra):
    rodar(voos, ate="prata")
    with pytest.raises(pipeline.QualidadeReprovada, match=regra):
        pipeline.qualidade(spark, RAIZ)


def test_voo_sem_clima_ou_destino_cadastrado_nao_some(spark, rodar):
    rodar([voo(1, hora=9), voo(2, hora=15, destino="SJU")])
    fato = {r.destino: r.condicao_tempo for r in spark.table("ouro_fato_voos").collect()}
    assert fato["SJU"] == "sem leitura" and len(fato) == 2
    destinos = {r.aeroporto: r.cadastrado for r in spark.table("ouro_dim_aeroporto").collect()}
    assert destinos == {"JFK": True, "LAX": True, "SJU": False}


def test_efeito_domino_olha_so_a_mesma_aeronave_no_mesmo_dia(spark, rodar):
    rodar([
        voo(1, hora=8, atraso=40),
        voo(2, hora=10, atraso=None, chegada="NA"),  # cancelado não conta como voo anterior
        voo(3, hora=12, atraso=30),
        voo(4, hora=9, matricula="N2"),
        voo(5, hora=8, dia=2),
        voo(6, hora=13, matricula="NA"),
        voo(7, hora=14, matricula="NA"),
    ])
    anteriores = {int(r.id_voo.split("|")[2]): r.anterior_atrasado for r in spark.table("ouro_fato_voos").collect()}
    assert anteriores == {1: None, 2: None, 3: 1, 4: None, 5: None, 6: None, 7: None}


def test_indice_compara_com_as_outras_companhias_da_mesma_hora(spark, rodar):
    # De manhã, BB atrasa 10% e AA 20%. À noite as duas atrasam 50%, mas só AA voa muito nesse horário.
    def lote(companhia, hora, total, atrasados, inicio):
        return [voo(inicio + i, hora=hora, atraso=60 if i < atrasados else 0, companhia=companhia, matricula="NA") for i in range(total)]

    rodar(lote("AA", 8, 200, 40, 1) + lote("AA", 18, 1000, 500, 1000) + lote("BB", 8, 1000, 100, 1) + lote("BB", 18, 20, 10, 3000))
    linhas = {r.companhia: r for r in spark.table("ouro_companhia_comparavel").collect()}
    # AA: esperado = 200 * 10% + 1000 * 50% = 520; observado = 540.
    assert linhas["AA"].pct_atrasados == 45.0
    assert linhas["AA"].indice == 1.04
    # BB: esperado = 1000 * 20% + 20 * 50% = 210; observado = 110.
    assert linhas["BB"].indice == 0.52
    assert float(linhas["BB"].pct_comparavel) == 100.0


def test_rodar_de_novo_nao_duplica(spark, rodar):
    for _ in range(2):
        rodar([voo(1), voo(2)])
    assert spark.table("ouro_fato_voos").count() == 2
