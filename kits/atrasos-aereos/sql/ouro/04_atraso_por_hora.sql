CREATE OR REPLACE TABLE ouro_atraso_por_hora AS
SELECT
  hora_programada,
  count(*)                                        AS voos,
  count_if(situacao = 'cancelado')                AS cancelados,
  count(partiu_atrasado)                          AS partidas,
  sum(partiu_atrasado)                            AS atrasados,
  round(100 * avg(partiu_atrasado), 1)            AS pct_atrasados
FROM ouro_fato_voos
GROUP BY hora_programada
