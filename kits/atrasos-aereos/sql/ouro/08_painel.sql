-- Agregado que alimenta o painel do case. Só contagens: as taxas são calculadas depois do filtro.
CREATE OR REPLACE TABLE ouro_painel AS
SELECT
  companhia, origem, mes, hora_programada AS hora,
  count(*)                         AS voos,
  count_if(situacao = 'cancelado') AS cancelados,
  sum(partiu_atrasado)             AS atrasados
FROM ouro_fato_voos
GROUP BY companhia, origem, mes, hora_programada
