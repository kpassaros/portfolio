"""Previsão de atraso: treina, compara e registra os modelos no MLflow.

    python src/modelo.py --local .dados

Pergunta: 2 horas antes da partida prevista, qual é a chance de o voo sair com 15 minutos ou mais de atraso?
A separação é por data (treino, validação e teste em sequência), para o teste imitar o uso real.
"""
import argparse
from pathlib import Path

import mlflow
import numpy as np
import pandas as pd
from mlflow.models import infer_signature
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder, StandardScaler

CATEGORICAS = ["companhia", "origem", "destino"]
AGENDA = ["hora", "dia_semana", "duracao_prevista_min"]
HISTORICO = ["atraso_28d_voo", "partidas_28d_voo"]
DO_DIA = ["partidas_recentes_aeroporto", "atraso_recente_aeroporto", "atraso_recente_companhia", "cancelamento_recente_aeroporto"]
NOMES = {
    "companhia": "Companhia", "origem": "Aeroporto de origem", "destino": "Aeroporto de destino", "hora": "Hora prevista",
    "dia_semana": "Dia da semana", "duracao_prevista_min": "Duração prevista", "atraso_28d_voo": "Atrasos do mesmo voo em 28 dias",
    "partidas_28d_voo": "Partidas do mesmo voo em 28 dias", "partidas_recentes_aeroporto": "Movimento recente no aeroporto",
    "atraso_recente_aeroporto": "Atrasos recentes no aeroporto", "atraso_recente_companhia": "Atrasos recentes da companhia",
    "cancelamento_recente_aeroporto": "Cancelamentos recentes no aeroporto",
}


class TaxaHistorica:
    """Referência simples: a taxa de atraso do aeroporto naquela hora, puxada para a média quando há poucos voos."""

    def fit(self, X, y, peso=50):
        dados = pd.DataFrame({"origem": X["origem"], "hora": X["hora"], "y": y})
        self.media = y.mean()
        grupo = dados.groupby(["origem", "hora"])["y"].agg(["sum", "count"])
        self.taxa = ((grupo["sum"] + peso * self.media) / (grupo["count"] + peso)).to_dict()
        return self

    def predict_proba(self, X):
        p = np.array([self.taxa.get(chave, self.media) for chave in zip(X["origem"], X["hora"])])
        return np.column_stack([1 - p, p])


def arvores(numericas):
    preparo = ColumnTransformer(
        [("cat", OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=np.nan, max_categories=200), CATEGORICAS),
         ("num", "passthrough", numericas)], verbose_feature_names_out=False)
    return make_pipeline(preparo, HistGradientBoostingClassifier(
        learning_rate=0.06, max_iter=250, max_leaf_nodes=31, min_samples_leaf=200, l2_regularization=1.0,
        categorical_features=[0, 1, 2], early_stopping=False, random_state=7))


def candidatos():
    linear = ColumnTransformer([
        ("cat", OneHotEncoder(handle_unknown="infrequent_if_exist", min_frequency=100), CATEGORICAS + ["hora"]),
        ("num", make_pipeline(SimpleImputer(strategy="median"), StandardScaler()), ["dia_semana", "duracao_prevista_min", *HISTORICO, *DO_DIA]),
    ])
    todas = AGENDA + HISTORICO + DO_DIA
    return {
        "Taxa histórica por aeroporto e hora": (TaxaHistorica(), ["origem", "hora"]),
        "Regressão logística": (make_pipeline(linear, LogisticRegression(max_iter=400)), CATEGORICAS + todas),
        "Árvores sem a situação do dia": (arvores(AGENDA + HISTORICO), CATEGORICAS + AGENDA + HISTORICO),
        "Árvores com a situação do dia": (arvores(todas), CATEGORICAS + todas),
    }


def separar(dados):
    """Último sexto dos dias para teste e o doze avos anterior para validação: com 12 meses, 2 meses e 1 mês."""
    dias = np.sort(dados["data_voo"].unique())
    if len(dias) < 12:
        raise ValueError("São necessários pelo menos 12 dias de voos para treinar.")
    corte_teste = dias[-(len(dias) // 6)]
    corte_validacao = dias[-(len(dias) // 6 + max(len(dias) // 12, 1))]
    return (dados[dados.data_voo < corte_validacao],
            dados[(dados.data_voo >= corte_validacao) & (dados.data_voo < corte_teste)],
            dados[dados.data_voo >= corte_teste])


def medir(y, p):
    topo = p >= np.quantile(p, 0.9)
    return {
        "auc": roc_auc_score(y, p),
        "precisao_media": average_precision_score(y, p),
        "brier": brier_score_loss(y, p),
        "atraso_no_decimo_de_maior_risco": float(y[topo].mean()),
        "atrasos_capturados_no_decimo": float(y[topo].sum() / y.sum()),
    }


def calibracao(y, p, faixas=10):
    ordem = pd.qcut(pd.Series(p).rank(method="first"), faixas, labels=False) + 1
    tabela = pd.DataFrame({"faixa": ordem, "previsto": p, "observado": np.asarray(y)}).groupby("faixa")
    return tabela.agg(voos=("previsto", "size"), previsto=("previsto", "mean"), observado=("observado", "mean")).reset_index()


def treinar(dados, registrar_como=None):
    """Escolhe pela validação e mede no teste uma única vez. Devolve as tabelas que o painel usa."""
    dados = dados.sort_values(["partida_prevista", "id_voo"]).reset_index(drop=True)
    for coluna in CATEGORICAS:
        dados[coluna] = dados[coluna].astype(object)
    for coluna in AGENDA + HISTORICO + DO_DIA:
        dados[coluna] = dados[coluna].astype("float64")
    # Voo cancelado ou sem horário real não tem rótulo: sai do treino e da avaliação.
    rotulados = dados[dados["partiu_atrasado"].notna()].copy()
    rotulados["partiu_atrasado"] = rotulados["partiu_atrasado"].astype(int)
    treino, validacao, teste = separar(rotulados)
    alvo = "partiu_atrasado"
    print(f"treino {len(treino)}, validação {len(validacao)}, teste {len(teste)} voos")

    linhas, ajustados = [], {}
    for nome, (modelo, colunas) in candidatos().items():
        with mlflow.start_run(run_name=nome) as execucao:
            modelo.fit(treino[colunas], treino[alvo])
            em_validacao = medir(validacao[alvo].to_numpy(), modelo.predict_proba(validacao[colunas])[:, 1])
            mlflow.log_params({"atributos": ", ".join(colunas), "voos_treino": len(treino),
                               "treino_de": str(treino.data_voo.min()), "treino_ate": str(treino.data_voo.max())})
            mlflow.log_metrics({f"validacao_{k}": v for k, v in em_validacao.items()})
            ajustados[nome] = (modelo, colunas, execucao.info.run_id, em_validacao)
            print(f"  {nome}: AUC na validação {em_validacao['auc']:.3f}")
    escolhido = max(ajustados, key=lambda n: ajustados[n][3]["auc"])

    for nome, (modelo, colunas, run_id, em_validacao) in ajustados.items():
        em_teste = medir(teste[alvo].to_numpy(), modelo.predict_proba(teste[colunas])[:, 1])
        with mlflow.start_run(run_id=run_id):
            mlflow.log_metrics({f"teste_{k}": v for k, v in em_teste.items()})
            mlflow.set_tag("escolhido", str(nome == escolhido).lower())
        linhas.append({"modelo": nome, "escolhido": nome == escolhido, "auc_validacao": em_validacao["auc"],
                       **{f"{k}_teste": v for k, v in em_teste.items()}})

    modelo, colunas, run_id, _ = ajustados[escolhido]
    p = modelo.predict_proba(teste[colunas])[:, 1]
    amostra = teste.sample(min(20000, len(teste)), random_state=7)
    importancia = permutation_importance(modelo, amostra[colunas], amostra[alvo], scoring="roc_auc", n_repeats=3, random_state=7) \
        if escolhido.startswith(("Árvores", "Regressão")) else None
    with mlflow.start_run(run_id=run_id):
        if importancia is not None:
            exemplo = teste[colunas].head(5)
            mlflow.sklearn.log_model(modelo, name="modelo", signature=infer_signature(exemplo, modelo.predict_proba(exemplo)),
                                     input_example=exemplo, pyfunc_predict_fn="predict_proba", registered_model_name=registrar_como,
                                     serialization_format="cloudpickle")
    periodo = pd.DataFrame([{"parte": nome, "de": str(parte.data_voo.min()), "ate": str(parte.data_voo.max()), "voos": len(parte),
                             "pct_atrasados": 100 * parte[alvo].mean()}
                            for nome, parte in [("treino", treino), ("validação", validacao), ("teste", teste)]])
    previsao = teste[["id_voo", "data_voo", "partida_prevista", "companhia", "numero_voo", "origem", "destino", alvo]].assign(risco=p)
    return {
        "modelo_comparacao": pd.DataFrame(linhas),
        "modelo_periodos": periodo,
        "modelo_calibracao": calibracao(teste[alvo], p),
        "modelo_importancia": pd.DataFrame({"atributo": [NOMES[c] for c in colunas],
                                            "queda_auc": importancia.importances_mean if importancia is not None else 0.0}),
        "ouro_previsao": previsao,
    }


def main(argv=None):
    from pipeline import preparar_sessao, sessao_local

    parser = argparse.ArgumentParser()
    parser.add_argument("--catalogo", default="workspace")
    parser.add_argument("--esquema", default="voos_brasil")
    parser.add_argument("--experimento", help="Caminho do experimento no Databricks")
    parser.add_argument("--local", metavar="PASTA")
    args = parser.parse_args(argv)

    if args.local:
        spark = sessao_local(args.local)
        mlflow.set_tracking_uri(f"sqlite:///{Path(args.local).resolve() / 'mlflow.db'}")
        if mlflow.get_experiment_by_name("voos-brasil") is None:
            mlflow.create_experiment("voos-brasil", artifact_location=(Path(args.local).resolve() / "mlflow").as_uri())
        mlflow.set_experiment("voos-brasil")
    else:
        from pyspark.sql import SparkSession

        spark = SparkSession.builder.getOrCreate()
        mlflow.set_registry_uri("databricks-uc")
        usuario = spark.sql("SELECT current_user()").first()[0]
        mlflow.set_experiment(args.experimento or f"/Users/{usuario}/voos-brasil-previsao")
    preparar_sessao(spark, args.catalogo, args.esquema, bool(args.local))
    dados = spark.table("ouro_atributos_previsao").toPandas()
    nome = "risco_atraso" if args.local else f"{args.catalogo}.{args.esquema}.risco_atraso"
    for tabela, conteudo in treinar(dados, nome).items():
        spark.createDataFrame(conteudo).write.mode("overwrite").option("overwriteSchema", True).saveAsTable(tabela)
        if tabela != "ouro_previsao":
            print(conteudo.round(3).to_string(index=False))


if __name__ == "__main__":
    main()
