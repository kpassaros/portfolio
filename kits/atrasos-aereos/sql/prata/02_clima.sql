-- Uma linha por aeroporto e hora. A chave é a hora em UTC: a hora local se repete no fim do horário de verão.
-- Vento acima de 100 mph é erro de medição (a fonte traz 1.048 mph) e vira NULL.
CREATE OR REPLACE TABLE prata_clima AS
SELECT
  origin                          AS origem,
  CAST(time_hour AS TIMESTAMP)    AS hora_utc,
  TRY_CAST(temp AS DOUBLE)        AS temperatura_f,
  CASE WHEN TRY_CAST(wind_speed AS DOUBLE) <= 100 THEN TRY_CAST(wind_speed AS DOUBLE) END AS vento_mph,
  TRY_CAST(wind_speed AS DOUBLE) > 100 AS vento_descartado,
  TRY_CAST(precip AS DOUBLE)      AS chuva_pol,
  TRY_CAST(visib AS DOUBLE)       AS visibilidade_milhas
FROM bronze_clima
