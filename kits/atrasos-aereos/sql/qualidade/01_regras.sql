-- Cada regra conta as linhas fora do esperado. Regra bloqueante com qualquer linha interrompe
-- o pipeline antes da camada ouro; regra de aviso registra a lacuna e segue.
CREATE OR REPLACE TABLE qualidade_regras AS
WITH medidas AS (
  SELECT 'V1 id do voo é único' AS regra, 'bloqueia' AS severidade,
         count(*) - count(DISTINCT id_voo) AS linhas_afetadas, count(*) AS linhas_avaliadas
  FROM prata_voos
  UNION ALL
  SELECT 'V2 nenhum voo se perde entre bronze e prata', 'bloqueia',
         abs((SELECT count(*) FROM bronze_voos) - (SELECT count(*) FROM prata_voos)),
         (SELECT count(*) FROM bronze_voos)
  UNION ALL
  SELECT 'V3 voo que partiu tem atraso de partida', 'bloqueia',
         count_if(partida_real_hhmm IS NOT NULL AND atraso_partida_min IS NULL), count(*)
  FROM prata_voos
  UNION ALL
  SELECT 'V4 origem é um dos três aeroportos de Nova York', 'bloqueia',
         count_if(origem IS NULL OR origem NOT IN ('EWR', 'JFK', 'LGA')), count(*)
  FROM prata_voos
  UNION ALL
  SELECT 'V5 companhia existe no cadastro', 'bloqueia',
         count_if(c.companhia IS NULL), count(*)
  FROM prata_voos v LEFT JOIN prata_companhias c ON c.companhia = v.companhia
  UNION ALL
  SELECT 'C1 clima tem uma linha por aeroporto e hora', 'bloqueia',
         count(*) - count(DISTINCT origem, hora_utc), count(*)
  FROM prata_clima
  UNION ALL
  SELECT 'C2 voo tem leitura de clima na hora programada', 'avisa',
         count_if(c.origem IS NULL), count(*)
  FROM prata_voos v LEFT JOIN prata_clima c ON c.origem = v.origem AND c.hora_utc = v.hora_utc
  UNION ALL
  SELECT 'C3 vento dentro do limite físico', 'avisa', count_if(vento_descartado), count(*)
  FROM prata_clima
  UNION ALL
  SELECT 'A1 destino existe no cadastro de aeroportos', 'avisa',
         count_if(a.aeroporto IS NULL), count(*)
  FROM prata_voos v LEFT JOIN prata_aeroportos a ON a.aeroporto = v.destino
  UNION ALL
  SELECT 'A2 matrícula informada existe no cadastro de aeronaves', 'avisa',
         count_if(n.matricula IS NULL), count(*)
  FROM prata_voos v LEFT JOIN prata_aeronaves n ON n.matricula = v.matricula
  WHERE v.matricula IS NOT NULL
)
SELECT
  *,
  CASE
    WHEN linhas_afetadas = 0     THEN 'OK'
    WHEN severidade = 'bloqueia' THEN 'REPROVADA'
    ELSE 'AVISO'
  END AS situacao
FROM medidas
