"""Cria ou atualiza o job e o aplicativo no workspace. Usado pelo notebook instalar_no_databricks."""
from pathlib import Path

NOME_APP = "voos-brasil"


def definicao_do_job(raiz, catalogo, esquema):
    """Lê o job de databricks.yml, para existir uma definição só."""
    import yaml

    texto = (Path(raiz) / "databricks.yml").read_text(encoding="utf-8")
    for chave, valor in {"workspace.file_path": str(raiz), "var.catalogo": catalogo, "var.esquema": esquema}.items():
        texto = texto.replace("${" + chave + "}", valor)
    job = yaml.safe_load(texto)["resources"]["jobs"]["voos_brasil"]
    for tarefa in job["tasks"]:
        tarefa["spark_python_task"]["python_file"] = str(Path(raiz) / tarefa["spark_python_task"]["python_file"])
    return job


def criar_job(w, raiz, catalogo, esquema):
    from databricks.sdk.service.jobs import JobSettings

    configuracao = JobSettings.from_dict(definicao_do_job(raiz, catalogo, esquema))
    existente = next(iter(w.jobs.list(name=configuracao.name)), None)
    if existente:
        w.jobs.reset(existente.job_id, configuracao)
        return existente.job_id
    return w.jobs.create(**{campo: getattr(configuracao, campo) for campo in
                            ["name", "max_concurrent_runs", "schedule", "parameters", "environments", "tasks"]}).job_id


def criar_app(w, spark, raiz, catalogo, esquema):
    from databricks.sdk.errors import NotFound
    from databricks.sdk.service.apps import (App, AppDeployment, AppResource, AppResourceSqlWarehouse,
                                             AppResourceSqlWarehouseSqlWarehousePermission, ComputeState)

    armazem = next(iter(w.warehouses.list()), None)
    if armazem is None:
        raise RuntimeError("Nenhum SQL warehouse no workspace. Crie um em SQL Warehouses e rode de novo.")
    recurso = AppResource(name="sql-warehouse", sql_warehouse=AppResourceSqlWarehouse(
        id=armazem.id, permission=AppResourceSqlWarehouseSqlWarehousePermission.CAN_USE))
    try:
        app = w.apps.get(NOME_APP)
        if app.compute_status and app.compute_status.state == ComputeState.STOPPED:
            app = w.apps.start_and_wait(NOME_APP)
    except NotFound:
        app = w.apps.create_and_wait(App(name=NOME_APP, description="Atrasos nos voos domésticos do Brasil", resources=[recurso]))
    # O aplicativo tem identidade própria e recebe só leitura, só neste esquema.
    identidade = app.service_principal_client_id
    spark.sql(f"GRANT USE CATALOG ON CATALOG `{catalogo}` TO `{identidade}`")
    spark.sql(f"GRANT USE SCHEMA, SELECT ON SCHEMA `{catalogo}`.`{esquema}` TO `{identidade}`")
    w.apps.deploy_and_wait(NOME_APP, AppDeployment(source_code_path=str(Path(raiz) / "app")))
    return w.apps.get(NOME_APP).url
