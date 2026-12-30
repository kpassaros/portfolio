# Databricks notebook source
# MAGIC %md
# MAGIC # Atrasos Aéreos
# MAGIC Clique em **Run all**. O notebook instala a base pública, executa as quatro etapas do pipeline e compara
# MAGIC as tabelas criadas aqui com os resultados guardados no repositório.

# COMMAND ----------

# MAGIC %pip install nycflights13==0.0.3

# COMMAND ----------

import os
import sys
from pathlib import Path

raiz = Path(os.getcwd())
sys.path.insert(0, str(raiz / "src"))
import exportar
import pipeline

catalogo = spark.sql("SELECT current_catalog()").first()[0]
pipeline.main(["--etapa", "tudo", "--raiz", str(raiz), "--catalogo", catalogo])

# COMMAND ----------

# MAGIC %md
# MAGIC ## Conferência
# MAGIC Cada tabela precisa sair igual à da execução em Spark local.

# COMMAND ----------

conferencia = [
    (tabela, "igual" if exportar.para_csv(spark, tabela) == (raiz / f"resultados/{tabela}.csv").read_text(encoding="utf-8") else "DIFERENTE")
    for tabela in exportar.ORDEM
]
display(spark.createDataFrame(conferencia, "tabela STRING, resultado STRING"))
print("Catálogo:", catalogo, "| Spark:", spark.version, "| Voos:", spark.table("ouro_fato_voos").count())

# COMMAND ----------

display(spark.table("ouro_companhia_comparavel").orderBy("posicao_ajustada"))
