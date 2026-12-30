-- Comparar o percentual bruto pune quem voa mais à tarde ou nos meses cheios.
-- Aqui, cada partida recebe como referência a taxa das OUTRAS companhias no mesmo
-- aeroporto, mês e hora. O índice é observado / esperado: 1,00 significa igual às demais.
CREATE OR REPLACE TABLE ouro_companhia_comparavel AS
WITH por_companhia AS (
  SELECT companhia, origem, mes, hora_programada,
         count(*) AS partidas, sum(partiu_atrasado) AS atrasados
  FROM ouro_fato_voos
  WHERE partiu_atrasado IS NOT NULL
  GROUP BY companhia, origem, mes, hora_programada
),
com_grupo AS (
  SELECT *,
         (sum(partidas) OVER grupo) - partidas   AS partidas_outras,
         (sum(atrasados) OVER grupo) - atrasados AS atrasados_outras
  FROM por_companhia
  WINDOW grupo AS (PARTITION BY origem, mes, hora_programada)
),
totais AS (
  SELECT
    companhia,
    sum(partidas)  AS partidas,
    sum(atrasados) AS atrasados,
    sum(CASE WHEN partidas_outras > 0 THEN partidas END)  AS partidas_comparaveis,
    sum(CASE WHEN partidas_outras > 0 THEN atrasados END) AS atrasados_comparaveis,
    sum(CASE WHEN partidas_outras > 0
             THEN partidas * CAST(atrasados_outras AS DOUBLE) / partidas_outras END) AS atrasados_esperados
  FROM com_grupo
  GROUP BY companhia
)
SELECT
  t.companhia,
  d.nome,
  t.partidas,
  t.atrasados,
  round(100 * t.atrasados / t.partidas, 1)                         AS pct_atrasados,
  round(100 * t.partidas_comparaveis / t.partidas, 1)              AS pct_comparavel,
  round(100 * t.atrasados_esperados / t.partidas_comparaveis, 1)   AS pct_esperado,
  round(t.atrasados_comparaveis / nullif(t.atrasados_esperados, 0), 2)        AS indice,
  rank() OVER (ORDER BY t.atrasados / t.partidas DESC)                         AS posicao_bruta,
  rank() OVER (ORDER BY t.atrasados_comparaveis / nullif(t.atrasados_esperados, 0) DESC)  AS posicao_ajustada
FROM totais t
JOIN ouro_dim_companhia d ON d.companhia = t.companhia
-- Abaixo de 1.000 partidas no ano, a taxa oscila demais para entrar em um ranking.
WHERE t.partidas >= 1000
