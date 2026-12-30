-- Cubo do painel. Só contagens: as taxas são calculadas depois do filtro.
CREATE OR REPLACE TABLE ouro_painel AS
SELECT
  mes, companhia_nome AS companhia, origem, hora,
  count(*)                          AS voos,
  count_if(situacao = 'CANCELADO')  AS cancelados,
  count(partiu_atrasado)            AS partidas,
  coalesce(sum(partiu_atrasado), 0) AS atrasados,
  count_if(atraso_partida_min >= 60) AS atrasados_1h
FROM ouro_fato_voos
GROUP BY ALL
