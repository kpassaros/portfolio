-- O atingimento melhorou porque vendeu mais ou porque a meta caiu?
-- Metas e vendas são empilhadas no mesmo grão antes da soma, para o JOIN não duplicar valores.
WITH base AS (
  SELECT
    unidade_id, marca_id, competencia,
    IF(versao = 1, valor_meta, 0)  AS meta_original,
    IF(vigente = 1, valor_meta, 0) AS meta_vigente,
    0 AS venda
  FROM meta_historico
  UNION ALL
  SELECT unidade_id, marca_id, competencia, 0, 0, valor_venda FROM venda
), por_chave AS (
  SELECT
    unidade_id, marca_id, competencia,
    SUM(meta_original) AS meta_original,
    SUM(meta_vigente)  AS meta_vigente,
    SUM(venda)         AS venda
  FROM base
  GROUP BY unidade_id, marca_id, competencia
)
SELECT
  DATE_FORMAT(p.competencia, '%Y-%m') AS competencia,
  u.unidade,
  ROUND(100 * SUM(IF(p.meta_vigente > 0, p.venda, 0)) / SUM(p.meta_original), 1) AS pct_original,
  ROUND(100 * SUM(IF(p.meta_vigente > 0, p.venda, 0)) / SUM(p.meta_vigente), 1)  AS pct_vigente,
  SUM(p.meta_original) AS meta_original,
  SUM(p.meta_vigente)  AS meta_vigente,
  SUM(IF(p.meta_vigente > 0, p.venda, 0)) AS venda_com_meta,
  SUM(IF(p.meta_vigente = 0, p.venda, 0)) AS venda_sem_meta
FROM por_chave p
JOIN dim_unidade u USING (unidade_id)
WHERE p.competencia <= (SELECT MAX(competencia) FROM venda)
GROUP BY p.competencia, u.unidade
ORDER BY p.competencia DESC, pct_vigente DESC;
