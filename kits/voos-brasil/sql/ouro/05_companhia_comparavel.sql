-- O percentual bruto pune quem voa mais à noite ou nos aeroportos cheios. Aqui, cada partida recebe
-- como referência a taxa das OUTRAS companhias no mesmo aeroporto, mês e hora.
-- O índice é observado / esperado: 1,00 significa igual às demais.
CREATE OR REPLACE TABLE ouro_companhia_comparavel AS
WITH por_companhia AS (
  SELECT companhia_nome AS companhia, origem, mes, hora,
         count(*) AS partidas, sum(partiu_atrasado) AS atrasados
  FROM ouro_fato_voos
  WHERE partiu_atrasado IS NOT NULL
  GROUP BY ALL
),
com_grupo AS (
  SELECT *,
         (sum(partidas) OVER grupo) - partidas   AS partidas_outras,
         (sum(atrasados) OVER grupo) - atrasados AS atrasados_outras
  FROM por_companhia
  WINDOW grupo AS (PARTITION BY origem, mes, hora)
),
totais AS (
  SELECT
    companhia,
    sum(partidas) AS partidas, sum(atrasados) AS atrasados,
    sum(CASE WHEN partidas_outras > 0 THEN partidas END)  AS partidas_comparaveis,
    sum(CASE WHEN partidas_outras > 0 THEN atrasados END) AS atrasados_comparaveis,
    sum(CASE WHEN partidas_outras > 0
             THEN partidas * CAST(atrasados_outras AS DOUBLE) / partidas_outras END) AS atrasados_esperados
  FROM com_grupo
  GROUP BY companhia
)
SELECT
  companhia, partidas, atrasados,
  round(100 * atrasados / partidas, 1)                                    AS pct_atrasados,
  round(100 * partidas_comparaveis / partidas, 1)                         AS pct_comparavel,
  round(100 * atrasados_comparaveis / nullif(partidas_comparaveis, 0), 1) AS pct_observado,
  round(100 * atrasados_esperados / nullif(partidas_comparaveis, 0), 1)   AS pct_esperado,
  round(atrasados_comparaveis / nullif(atrasados_esperados, 0), 2)        AS indice
FROM totais
-- Com poucas partidas, a taxa oscila demais para comparar.
WHERE partidas >= 500
