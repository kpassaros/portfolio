"""Painel no Databricks Apps: serve a interface e lê as tabelas ouro pelo SQL warehouse."""
import datetime
import decimal
import os
import re
import time

from databricks import sql
from databricks.sdk.core import Config
from flask import Flask, abort, jsonify, send_from_directory

from consultas import CONSULTAS, VOOS_DO_DIA

CATALOGO = os.environ.get("CATALOGO", "workspace")
ESQUEMA = os.environ.get("ESQUEMA", "voos_brasil")
VALIDADE = 600  # segundos: os dados só mudam quando o job roda

app = Flask(__name__, static_folder=None)
guardado = {}


def simples(valor):
    if isinstance(valor, decimal.Decimal):
        return float(valor)
    if isinstance(valor, (datetime.date, datetime.datetime)):
        return valor.isoformat()
    return valor


def consultar(consultas):
    """Autentica com a identidade do próprio aplicativo, que só tem permissão de leitura."""
    config = Config()
    with sql.connect(server_hostname=config.host.removeprefix("https://"), http_path=f"/sql/1.0/warehouses/{os.environ['WAREHOUSE_ID']}",
                     credentials_provider=lambda: config.authenticate, catalog=CATALOGO, schema=ESQUEMA) as conexao, conexao.cursor() as cursor:
        saida = {}
        for nome, texto in consultas.items():
            cursor.execute(texto)
            saida[nome] = {"colunas": [c[0] for c in cursor.description], "linhas": [[simples(v) for v in linha] for linha in cursor.fetchall()]}
        return saida


def com_memoria(chave, consultas):
    if chave not in guardado or time.time() - guardado[chave][0] > VALIDADE:
        guardado[chave] = (time.time(), consultar(consultas))
    return guardado[chave][1]


@app.get("/dados/painel.json")
def painel():
    return jsonify(com_memoria("painel", CONSULTAS))


@app.get("/dados/voos/<dia>.json")
def voos(dia):
    # O dia entra no texto da consulta, então só passa no formato exato de data.
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", dia):
        abort(404)
    return jsonify(com_memoria(dia, {"voos": VOOS_DO_DIA.format(dia=dia)})["voos"])


@app.get("/")
def inicio():
    return send_from_directory("estatico", "index.html")


@app.get("/<path:arquivo>")
def estatico(arquivo):
    return send_from_directory("estatico", arquivo)
