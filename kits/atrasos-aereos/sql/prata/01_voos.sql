-- Uma linha por voo programado, com tipos corretos e a situação explícita.
-- 'NA' na fonte vira NULL. Cancelamento não é atraso zero: fica fora dos cálculos de atraso.
CREATE OR REPLACE TABLE prata_voos AS
WITH tipado AS (
  SELECT
    make_date(CAST(year AS INT), CAST(month AS INT), CAST(day AS INT)) AS data_voo,
    carrier                              AS companhia,
    CAST(flight AS INT)                  AS numero_voo,
    NULLIF(tailnum, 'NA')                AS matricula,
    origin                               AS origem,
    dest                                 AS destino,
    CAST(hour AS INT)                    AS hora_programada,
    -- time_hour vem em UTC e truncado na hora; o minuto completa o horário programado.
    CAST(time_hour AS TIMESTAMP)         AS hora_utc,
    CAST(time_hour AS TIMESTAMP) + make_interval(0, 0, 0, 0, 0, CAST(minute AS INT)) AS partida_programada_utc,
    TRY_CAST(dep_time AS INT)            AS partida_real_hhmm,
    TRY_CAST(dep_delay AS INT)           AS atraso_partida_min,
    TRY_CAST(arr_delay AS INT)           AS atraso_chegada_min,
    CAST(distance AS INT)                AS distancia_milhas
  FROM bronze_voos
)
SELECT
  concat_ws('|', data_voo, companhia, numero_voo, origem) AS id_voo,
  *,
  CASE
    WHEN partida_real_hhmm IS NULL  THEN 'cancelado'
    WHEN atraso_chegada_min IS NULL THEN 'sem chegada registrada'
    ELSE 'realizado'
  END AS situacao,
  -- 15 minutos é o corte de pontualidade usado pelo Departamento de Transportes dos EUA.
  CASE WHEN partida_real_hhmm IS NOT NULL THEN CAST(atraso_partida_min >= 15 AS INT) END AS partiu_atrasado
FROM tipado
