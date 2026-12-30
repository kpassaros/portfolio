-- Confere o resultado com os números do aplicativo. Todas as linhas devem sair com "ok".
WITH esperado AS (
  SELECT * FROM UNNEST([
    STRUCT('Títulos aceitos' AS item, 6434 AS valor),
    ('Registros rejeitados', 35),
    ('Vendido no período, em reais', 29713629),
    ('Clientes que pagaram em dia', 190),
    ('Não pago, em reais', 1247378),
    ('Carteira em 30/11/2026, em reais', 4586794)
  ])
),
obtido AS (
  SELECT 'Títulos aceitos' AS item, COUNT(*) AS valor FROM credito.prata_titulos
  UNION ALL SELECT 'Registros rejeitados', COUNT(*) FROM credito.prata_rejeitados
  UNION ALL SELECT 'Vendido no período, em reais', CAST(ROUND(SUM(valor)) AS INT64) FROM credito.ouro_caminho_do_dinheiro
  UNION ALL SELECT 'Clientes que pagaram em dia', MAX(clientes) FROM credito.ouro_caminho_do_dinheiro WHERE ordem = 1
  UNION ALL SELECT 'Não pago, em reais', CAST(ROUND(SUM(valor)) AS INT64) FROM credito.ouro_caminho_do_dinheiro WHERE ordem = 6
  UNION ALL SELECT 'Carteira em 30/11/2026, em reais', CAST(ROUND(SUM(em_dia + de_1_a_30 + de_31_a_60 + de_61_a_90 + mais_de_90)) AS INT64)
    FROM credito.ouro_carteira_mensal WHERE mes = DATE '2026-11-30'
)
SELECT e.item, e.valor AS esperado, o.valor AS obtido, IF(e.valor = o.valor, 'ok', 'diferente') AS situacao
FROM esperado AS e
LEFT JOIN obtido AS o ON o.item = e.item
ORDER BY e.item;
