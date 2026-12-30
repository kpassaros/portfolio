"""Roda os mesmos arquivos SQL do job sobre meses mínimos, em Spark local."""
import json
import sys
import types
from pathlib import Path

import pandas as pd
import pytest

RAIZ = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(RAIZ / "src"), str(RAIZ / "app")]
import exportar  # noqa: E402
import modelo  # noqa: E402
import pipeline  # noqa: E402


def linha(numero="1000", dia="2026-11-01", prevista="10:00", real="10:00", situacao="REALIZADO", empresa="GLO", origem="SBGR", destino="SBBR"):
    """real=None cria um voo sem partida; real pode trazer a data completa."""
    horas = "null" if real is None else real if len(real) > 5 else f"{dia} {real}:00"
    return [empresa, numero, "0", "N", origem, destino, f"{dia} {prevista}:00", horas, f"{dia} 23:00:00", "null" if real is None else f"{dia} 23:00:00", situacao, "N/A"]


def mes_cheio(mes, dias, **campos):
    return [linha(dia=f"{mes}-{d:02d}", **campos) for d in range(1, dias + 1)]


def gravar(pasta, mes, linhas, cabecalho=pipeline.CABECALHO):
    ano, m = mes.split("-")
    texto = ["Atualizado em: 2026-12-30"] + [";".join(f'"{c}"' for c in l) for l in [cabecalho, *linhas]]
    (pasta / f"VRA_{ano}{int(m)}.csv").write_text("\r\n".join(texto) + "\r\n", encoding="utf-8-sig")


@pytest.fixture(scope="session")
def spark(tmp_path_factory):
    sessao = pipeline.sessao_local(tmp_path_factory.mktemp("spark"))
    yield sessao
    sessao.stop()


@pytest.fixture
def base(spark, tmp_path, request):
    esquema = f"t_{abs(hash(request.node.name)) % 10**8}"
    pipeline.preparar_sessao(spark, None, esquema, local=True)
    yield lambda meses="automatico", etapa="tudo": pipeline.rodar(spark, RAIZ, tmp_path, etapa, meses, baixar_arquivos=False)
    spark.sql(f"DROP SCHEMA {esquema} CASCADE")


def test_carga_mensal_insere_corrige_retira_e_nao_duplica(spark, base, tmp_path):
    novembro = mes_cheio("2026-11", 30)
    gravar(tmp_path, "2026-11", [*novembro, linha("2000", prevista="08:00", real="08:00"), linha("3000")])
    base()
    # Republicação: o 2000 ganha atraso e o 3000 some. Dezembro ainda não existe.
    gravar(tmp_path, "2026-11", [*novembro, linha("2000", prevista="08:00", real="08:20")])
    base()
    base()
    cargas = [tuple(r)[1:6] for r in spark.sql("SELECT * FROM controle_cargas ORDER BY carregado_em").collect()]
    assert cargas == [(32, 32, 0, 0, 0), (31, 0, 1, 30, 1), (31, 0, 0, 31, 0)]
    voos = {r.numero_voo: r.partiu_atrasado for r in spark.table("ouro_fato_voos").collect()}
    assert spark.table("ouro_fato_voos").count() == 31 and voos == {"1000": 0, "2000": 1}


def test_mes_seguinte_entra_e_voo_de_mes_nao_carregado_espera(spark, base, tmp_path):
    gravar(tmp_path, "2026-11", [*mes_cheio("2026-11", 30), linha("9", dia="2026-12-01")])
    base()
    assert spark.table("prata_voos").count() == 31 and spark.table("ouro_fato_voos").count() == 30
    gravar(tmp_path, "2026-12", [*mes_cheio("2026-12", 31), linha("9", dia="2026-12-01")])
    base()
    assert [r.mes for r in spark.table("lote_meses").orderBy("mes").collect()] == ["2026-11", "2026-12"]
    assert spark.table("ouro_fato_voos").count() == 62


def test_lote_reprovado_nao_muda_o_que_ja_foi_publicado(spark, base, tmp_path):
    gravar(tmp_path, "2026-11", mes_cheio("2026-11", 30))
    base()
    gravar(tmp_path, "2026-12", mes_cheio("2026-12", 20))  # mês pela metade
    with pytest.raises(pipeline.QualidadeReprovada, match="B6"):
        base("2026-12")
    assert spark.table("prata_voos").count() == 30
    assert spark.sql("SELECT max(mes) AS m FROM controle_cargas").first().m == "2026-11"
    assert spark.table("qualidade_historico").where("situacao = 'REPROVADA'").count() == 1


def test_lote_separa_voos_cruzados_datas_e_atrasos(spark, base, tmp_path):
    dia = "2026-11-02"
    # Dois voos com o mesmo número no dia: a fonte traz as quatro combinações de previsto e real.
    cruzados = [linha("90", dia, p, f"{dia} {r}:00") for p in ("00:35", "23:00") for r in ("00:34", "22:57")]
    cancelado = linha("91", dia, real=None, situacao="CANCELADO")
    antigo = linha("92", dia)
    antigo[6:10] = ["02/11/2026 10:00", "02/11/2026 10:15", "02/11/2026 12:00", "02/11/2026 12:00"]
    fracao = linha("93", dia, real=f"{dia} 10:13:59.900000000")
    trocado = linha("94", dia, prevista="20:00", real="05:00")
    gravar(tmp_path, "2026-11", [*cruzados, cancelado, antigo, fracao, trocado])
    base("2026-11", "bronze")
    base("2026-11", "prata")
    atrasos = sorted((r.numero_voo, r.atraso_partida_min, r.partiu_atrasado) for r in spark.table("lote_voos").where("numero_voo <> '90'").collect())
    assert atrasos == [("91", None, None), ("92", 15, 1), ("93", 14, 0), ("94", None, None)]
    assert sorted(r.atraso_partida_min for r in spark.table("lote_voos").where("numero_voo = '90'").collect()) == [-3, -1]


def test_atributos_so_usam_o_que_se_sabe_duas_horas_antes(spark, base, tmp_path):
    gravar(tmp_path, "2026-11", [
        *mes_cheio("2026-11", 30, prevista="02:00", real="02:00", origem="SBSP"),
        linha("1", prevista="12:00", real="13:00"),   # 5h15 antes do alvo: ainda conta
        linha("2", prevista="15:00", real="15:00"),   # 2h15 antes: conta
        linha("3", prevista="15:01", real="17:00"),   # o atraso ainda não era conhecido
        linha("4", prevista="17:15", real="17:15"),
    ])
    base()
    alvo = spark.table("ouro_atributos_previsao").where("numero_voo = '4'").first()
    assert (alvo.partidas_recentes_aeroporto, alvo.atraso_recente_aeroporto) == (2, 0.5)
    assert alvo.partidas_28d_voo == 0


def test_indice_compara_com_as_outras_companhias_da_mesma_hora(spark, base, tmp_path):
    def lote(empresa, hora, total, atrasados):
        return [linha(str(i), f"2026-11-{i % 30 + 1:02d}", f"{hora}:00", f"{hora}:{30 if i < atrasados else 0:02d}", empresa=empresa) for i in range(total)]

    voos = lote("GLO", "08", 200, 40) + lote("GLO", "18", 1000, 500) + lote("AZU", "08", 1000, 100) + lote("AZU", "18", 20, 10)
    # O número repete de manhã e à noite; o horário previsto diferencia os voos.
    gravar(tmp_path, "2026-11", voos)
    base()
    indices = {r.companhia: r.indice for r in spark.table("ouro_companhia_comparavel").collect()}
    # Gol: esperado = 200 x 10% + 1000 x 50% = 520, observado 540. Azul: esperado = 1000 x 20% + 20 x 50% = 210, observado 110.
    assert indices == {"Gol": 1.04, "Azul": 0.52}


def test_nome_do_arquivo_cabecalho_e_meses(tmp_path):
    for nome in ("VRA_20261.csv", "VRA_202612.csv", "abc-VRA_202510.csv", "outro.csv"):
        (tmp_path / nome).write_text("")
    assert sorted(pipeline.arquivos_na_entrada(tmp_path)) == ["2025-10", "2026-01", "2026-12"]
    assert pipeline.somar_meses("2025-12", 1) == "2026-01"
    assert pipeline.escolher_meses(None, "2025-12..2026-02", tmp_path) == ["2025-12", "2026-01", "2026-02"]
    (tmp_path / "x.csv").write_text("<html>bloqueado</html>")
    with pytest.raises(pipeline.ArquivoInvalido):
        pipeline.data_publicacao(tmp_path / "x.csv")


def test_treino_validacao_e_teste_seguem_a_ordem_do_tempo():
    dados = pd.DataFrame({"data_voo": pd.date_range("2026-01-01", periods=360).date})
    treino, validacao, teste = modelo.separar(dados)
    assert (len(treino), len(validacao), len(teste)) == (270, 30, 60)
    assert treino.data_voo.max() < validacao.data_voo.min() and validacao.data_voo.max() < teste.data_voo.min()


def test_painel_mostra_o_sql_em_vigor_e_recusa_dia_invalido(monkeypatch):
    publicado = json.loads((RAIZ / "app/estatico/sql.json").read_text(encoding="utf-8"))
    assert publicado == {str(a.relative_to(RAIZ / "sql").with_suffix("")): a.read_text(encoding="utf-8") for a in (RAIZ / "sql").glob("*/*.sql")}, \
        "rode python src/exportar.py para atualizar app/estatico/sql.json"
    # A conexão com o Databricks não existe aqui; só as rotas são exercitadas.
    for nome in ("databricks", "databricks.sql", "databricks.sdk", "databricks.sdk.core"):
        monkeypatch.setitem(sys.modules, nome, types.ModuleType(nome))
    sys.modules["databricks"].sql = sys.modules["databricks.sql"]
    sys.modules["databricks.sdk.core"].Config = None
    import app as painel

    monkeypatch.setattr(painel, "consultar", lambda consultas: {nome: {"colunas": [], "linhas": [texto]} for nome, texto in consultas.items()})
    cliente = painel.app.test_client()
    assert cliente.get("/").status_code == 200 and cliente.get("/app.js").status_code == 200
    assert "2026-11-01" in cliente.get("/dados/voos/2026-11-01.json").get_json()["linhas"][0]
    assert cliente.get("/dados/voos/2026-11-01'%20OR%201=1.json").status_code == 404
    assert cliente.get("/../app.py").status_code == 404
