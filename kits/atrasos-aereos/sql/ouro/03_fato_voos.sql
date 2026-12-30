-- Fato no grão de um voo programado, com o clima da hora e o voo anterior da mesma aeronave.
CREATE OR REPLACE TABLE ouro_fato_voos AS
WITH partidas AS (
  SELECT
    id_voo,
    lag(partiu_atrasado) OVER (
      PARTITION BY matricula, data_voo ORDER BY partida_programada_utc, id_voo
    ) AS anterior_atrasado
  FROM prata_voos
  WHERE situacao <> 'cancelado' AND matricula IS NOT NULL
)
SELECT
  v.id_voo, v.data_voo, month(v.data_voo) AS mes, v.hora_programada,
  v.companhia, v.origem, v.destino, v.matricula, v.situacao,
  v.atraso_partida_min, v.atraso_chegada_min, v.partiu_atrasado,
  -- NULL quando este é o primeiro voo do dia da aeronave saindo de Nova York.
  p.anterior_atrasado,
  c.chuva_pol, c.visibilidade_milhas, c.vento_mph,
  CASE
    WHEN c.origem IS NULL            THEN 'sem leitura'
    WHEN c.visibilidade_milhas < 3   THEN '1. visibilidade abaixo de 3 milhas'
    WHEN c.chuva_pol > 0             THEN '2. chuva'
    WHEN c.vento_mph >= 20           THEN '3. vento de 20 mph ou mais'
    ELSE '4. sem chuva, vento forte ou baixa visibilidade'
  END AS condicao_tempo
FROM prata_voos v
LEFT JOIN partidas p ON p.id_voo = v.id_voo
LEFT JOIN prata_clima c ON c.origem = v.origem AND c.hora_utc = v.hora_utc
