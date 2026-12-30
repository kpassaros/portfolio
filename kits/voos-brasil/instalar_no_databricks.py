# Databricks notebook source
# MAGIC %md
# MAGIC # Voos do Brasil
# MAGIC Clique em **Run all**. O notebook carrega 12 meses de voos da ANAC, treina a previsão, cria o job mensal
# MAGIC e publica o painel. Pode ser rodado de novo sem duplicar nada.

# COMMAND ----------

# MAGIC %pip install -q airportsdata==20261229 mlflow==3.19.0 scikit-learn==1.10.0 databricks-sdk==0.180.0 pyyaml==6.0.3

# COMMAND ----------

dbutils.library.restartPython()

# COMMAND ----------

import os
import sys
from pathlib import Path

raiz = Path(os.getcwd())
sys.path.insert(0, str(raiz / "src"))
import instalar
import modelo
import pipeline

MESES = "2025-12..2026-11"
ESQUEMA = "voos_brasil"
catalogo = spark.sql("SELECT current_catalog()").first()[0]
pipeline.preparar_sessao(spark, catalogo, ESQUEMA)
entrada = Path(f"/Volumes/{catalogo}/{ESQUEMA}/entrada")

# COMMAND ----------

# MAGIC %md
# MAGIC ## 1. Arquivos da ANAC
# MAGIC Se algum mês faltar, baixe o CSV no site da ANAC, envie para o volume indicado abaixo e clique em **Run all** de novo.

# COMMAND ----------

pedidos = pipeline.escolher_meses(spark, MESES, entrada)
for mes in pedidos:
    if mes not in pipeline.arquivos_na_entrada(entrada) and not pipeline.baixar(mes, entrada):
        # Se o primeiro que falta não baixa, o endereço está bloqueado e insistir só demora.
        break
faltam = [mes for mes in pedidos if mes not in pipeline.arquivos_na_entrada(entrada)]
if faltam:
    raise FileNotFoundError(f"Envie para {entrada} (Catalog > {catalogo} > {ESQUEMA} > entrada): {', '.join(faltam)}")
print("Os 12 meses estão no volume.")

# COMMAND ----------

# MAGIC %md
# MAGIC ## 2. Carga, qualidade e tabelas finais

# COMMAND ----------

pipeline.rodar(spark, raiz, entrada, meses=MESES, baixar_arquivos=False)

# COMMAND ----------

display(spark.table("controle_cargas").orderBy("carregado_em", "mes"))

# COMMAND ----------

display(spark.table("qualidade_lote").orderBy("regra"))

# COMMAND ----------

# MAGIC %md
# MAGIC ## 3. Previsão de atraso

# COMMAND ----------

modelo.main(["--catalogo", catalogo, "--esquema", ESQUEMA])

# COMMAND ----------

# MAGIC %md
# MAGIC ## 4. Job mensal
# MAGIC Cria o job e dispara uma execução. Ele relê o último mês e procura o seguinte.

# COMMAND ----------

from databricks.sdk import WorkspaceClient

w = WorkspaceClient()
job = instalar.criar_job(w, raiz, catalogo, ESQUEMA)
execucao = w.jobs.run_now(job).run_id
print(f"{w.config.host}/jobs/{job}/runs/{execucao}")

# COMMAND ----------

# MAGIC %md
# MAGIC ## 5. Painel
# MAGIC A primeira publicação leva alguns minutos.

# COMMAND ----------

print(instalar.criar_app(w, spark, raiz, catalogo, ESQUEMA))
