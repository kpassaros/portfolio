"""Consultas do painel. O aplicativo lê as tabelas ao vivo; src/exportar.py usa as mesmas para o site."""

CONSULTAS = {
    "cubo": "SELECT mes, companhia, origem, hora, voos, cancelados, partidas, atrasados, atrasados_1h FROM ouro_painel ORDER BY mes, companhia, origem, hora",
    "dias": "SELECT CAST(data_voo AS STRING) AS dia, companhia, voos, cancelados, partidas, atrasados FROM ouro_dia ORDER BY dia, companhia",
    # As 150 rotas com mais voos, com todos os meses e companhias.
    "rotas": """
        WITH maiores AS (
          SELECT origem, destino FROM ouro_rotas GROUP BY origem, destino ORDER BY sum(voos) DESC, origem, destino LIMIT 150
        )
        SELECT r.* FROM ouro_rotas r JOIN maiores m ON m.origem = r.origem AND m.destino = r.destino
        ORDER BY r.mes, r.companhia, r.origem, r.destino""",
    "aeroportos": "SELECT * FROM ouro_aeroportos ORDER BY voos DESC, aeroporto",
    "companhias": "SELECT * FROM ouro_companhia_comparavel ORDER BY indice, companhia",
    "cargas": """
        SELECT mes, voos_no_lote, inseridos, atualizados, sem_mudanca, retirados,
               CAST(publicado_pela_anac AS STRING) AS publicado_pela_anac, date_format(carregado_em, 'yyyy-MM-dd') AS carregado_em
        FROM controle_cargas ORDER BY controle_cargas.carregado_em, mes""",
    "regras": "SELECT lote, regra, severidade, linhas_afetadas, linhas_avaliadas, situacao FROM qualidade_historico ORDER BY verificado_em, regra",
    "modelos": "SELECT * FROM modelo_comparacao ORDER BY auc_validacao",
    "periodos": "SELECT * FROM modelo_periodos ORDER BY de",
    "calibracao": "SELECT * FROM modelo_calibracao ORDER BY faixa",
    "importancia": "SELECT * FROM modelo_importancia ORDER BY queda_auc DESC",
    "dias_previstos": """
        SELECT CAST(data_voo AS STRING) AS dia, count(*) AS voos, avg(risco) AS risco_medio, avg(partiu_atrasado) AS atraso_real
        FROM ouro_previsao GROUP BY data_voo ORDER BY dia""",
}

VOOS_DO_DIA = """
    SELECT date_format(partida_prevista, 'HH:mm') AS partida, companhia, numero_voo, origem, destino,
           round(risco, 3) AS risco, partiu_atrasado
    FROM ouro_previsao WHERE data_voo = DATE'{dia}' ORDER BY risco DESC, id_voo"""
