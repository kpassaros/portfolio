CREATE OR REPLACE TABLE ouro_atraso_por_tempo AS
SELECT
  condicao_tempo,
  count(*)                                                     AS voos,
  round(100 * count_if(situacao = 'cancelado') / count(*), 1)  AS pct_cancelados,
  round(100 * avg(partiu_atrasado), 1)                         AS pct_atrasados,
  -- Parcela de todos os atrasos do ano que ocorreu nesta condição.
  round(100 * sum(partiu_atrasado) / nullif(sum(sum(partiu_atrasado)) OVER (), 0), 1) AS pct_dos_atrasos
FROM ouro_fato_voos
GROUP BY condicao_tempo
