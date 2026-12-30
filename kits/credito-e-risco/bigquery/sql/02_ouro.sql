-- Ouro: uma tabela fato e três respostas. A data da base é 30/11/2026.

CREATE OR REPLACE TABLE credito.ouro_fato_titulos AS
SELECT
  t.numero, t.cliente, c.segmento, c.regiao, t.emissao, t.vencimento, t.valor, p.pago_em,
  DATE_DIFF(t.vencimento, t.emissao, DAY) AS prazo,
  -- Nulo quando está em aberto. Negativo quando pagou antes de vencer.
  DATE_DIFF(p.pago_em, t.vencimento, DAY) AS dias_atraso
FROM credito.prata_titulos AS t
INNER JOIN credito.prata_clientes AS c ON c.codigo = t.cliente
LEFT JOIN credito.prata_pagamentos AS p ON p.titulo = t.numero;

-- De tudo o que foi vendido, quando o dinheiro entrou.
-- Só entram títulos vencidos há pelo menos 180 dias: os recentes ainda não tiveram tempo de atrasar.
CREATE OR REPLACE TABLE credito.ouro_caminho_do_dinheiro AS
WITH etapas AS (
  SELECT
    CASE
      WHEN dias_atraso IS NULL THEN 6 WHEN dias_atraso <= 0 THEN 1 WHEN dias_atraso <= 30 THEN 2
      WHEN dias_atraso <= 60 THEN 3 WHEN dias_atraso <= 90 THEN 4 ELSE 5 END AS ordem,
    cliente, valor
  FROM credito.ouro_fato_titulos
  WHERE vencimento > DATE_SUB(DATE '2026-11-30', INTERVAL 540 DAY)
    AND vencimento <= DATE_SUB(DATE '2026-11-30', INTERVAL 180 DAY)
)
SELECT
  ordem,
  CASE ordem
    WHEN 1 THEN 'Em dia' WHEN 2 THEN '1 a 30 dias' WHEN 3 THEN '31 a 60 dias'
    WHEN 4 THEN '61 a 90 dias' WHEN 5 THEN 'Mais de 90' ELSE 'Não pago' END AS etapa,
  COUNT(*) AS titulos,
  -- O mesmo cliente pode estar em mais de uma etapa, por isso esta coluna não se soma.
  COUNT(DISTINCT cliente) AS clientes,
  SUM(valor) AS valor,
  ROUND(100 * SUM(valor) / SUM(SUM(valor)) OVER (), 1) AS percentual
FROM etapas
GROUP BY ordem;

-- Fotografia da carteira no fim de cada mês, só com o que já se sabia naquele dia.
CREATE OR REPLACE TABLE credito.ouro_carteira_mensal AS
WITH meses AS (
  SELECT LAST_DAY(m) AS fim
  FROM UNNEST(GENERATE_DATE_ARRAY(DATE '2024-01-01', DATE '2026-11-01', INTERVAL 1 MONTH)) AS m
),
abertos AS (
  SELECT m.fim, DATE_DIFF(m.fim, f.vencimento, DAY) AS atraso, f.valor
  FROM meses AS m
  INNER JOIN credito.ouro_fato_titulos AS f ON f.emissao <= m.fim
  WHERE (f.pago_em IS NULL OR f.pago_em > m.fim)
    -- Depois de 360 dias o título vira perda e sai da carteira.
    AND DATE_DIFF(m.fim, f.vencimento, DAY) <= 360
)
SELECT
  fim AS mes,
  SUM(IF(atraso <= 0, valor, 0)) AS em_dia,
  SUM(IF(atraso BETWEEN 1 AND 30, valor, 0)) AS de_1_a_30,
  SUM(IF(atraso BETWEEN 31 AND 60, valor, 0)) AS de_31_a_60,
  SUM(IF(atraso BETWEEN 61 AND 90, valor, 0)) AS de_61_a_90,
  SUM(IF(atraso > 90, valor, 0)) AS mais_de_90,
  ROUND(100 * SUM(IF(atraso > 30, valor, 0)) / SUM(valor), 1) AS inadimplencia
FROM abertos
GROUP BY fim;

-- Safra: do que foi vendido no trimestre, quanto estava com mais de 30 dias de atraso k meses depois.
CREATE OR REPLACE TABLE credito.ouro_safras AS
WITH vendas AS (
  SELECT DATE_TRUNC(emissao, QUARTER) AS trimestre, prazo, dias_atraso, valor
  FROM credito.ouro_fato_titulos
)
SELECT
  v.trimestre,
  k AS meses_depois,
  ROUND(100 * SUM(IF(k * 30.4 - v.prazo > 30 AND (v.dias_atraso IS NULL OR v.prazo + v.dias_atraso > k * 30.4), v.valor, 0)) / SUM(v.valor), 2) AS percentual
FROM vendas AS v
CROSS JOIN UNNEST(GENERATE_ARRAY(0, 12)) AS k
-- Só mostra meses que a safra inteira já viveu. A última safra termina na data da base.
WHERE k * 30.4 <= DATE_DIFF(DATE '2026-11-30', LEAST(LAST_DAY(DATE_ADD(v.trimestre, INTERVAL 2 MONTH)), DATE '2026-11-30'), DAY)
GROUP BY v.trimestre, k;
