-- Atributos da previsão. Tudo aqui já é conhecido 2 horas antes da partida prevista:
-- um atraso de 15 minutos só é fato 15 minutos depois do horário, então as janelas terminam 2h15 antes.
CREATE OR REPLACE TABLE ouro_atributos_previsao AS
WITH base AS (
  SELECT *, unix_timestamp(partida_prevista) AS t FROM ouro_fato_voos
)
SELECT
  id_voo, data_voo, partida_prevista, companhia_nome AS companhia, numero_voo, origem, destino, hora,
  dayofweek(data_voo) AS dia_semana,
  duracao_prevista_min,
  -- Situação do dia: partidas das últimas 3 horas conhecidas, no aeroporto, na companhia e no destino.
  count(partiu_atrasado) OVER aeroporto AS partidas_recentes_aeroporto,
  avg(partiu_atrasado)   OVER aeroporto AS atraso_recente_aeroporto,
  avg(partiu_atrasado)   OVER empresa   AS atraso_recente_companhia,
  avg(CASE WHEN situacao = 'CANCELADO' THEN 1.0 ELSE 0.0 END) OVER aeroporto AS cancelamento_recente_aeroporto,
  -- Histórico do próprio voo nos 28 dias anteriores, sem o dia em curso.
  avg(partiu_atrasado)   OVER mesmo_voo AS atraso_28d_voo,
  count(partiu_atrasado) OVER mesmo_voo AS partidas_28d_voo,
  partiu_atrasado
FROM base
WINDOW
  aeroporto AS (PARTITION BY origem ORDER BY t RANGE BETWEEN 18900 PRECEDING AND 8100 PRECEDING),
  empresa   AS (PARTITION BY companhia ORDER BY t RANGE BETWEEN 18900 PRECEDING AND 8100 PRECEDING),
  mesmo_voo AS (PARTITION BY companhia, numero_voo, origem, destino ORDER BY t RANGE BETWEEN 2419200 PRECEDING AND 72000 PRECEDING)
