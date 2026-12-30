CREATE OR REPLACE TABLE ouro_rotas AS
SELECT
  mes, companhia_nome AS companhia, origem, destino,
  count(*) AS voos, count_if(situacao = 'CANCELADO') AS cancelados,
  count(partiu_atrasado) AS partidas, coalesce(sum(partiu_atrasado), 0) AS atrasados
FROM ouro_fato_voos
GROUP BY ALL
