-- O que mudou em cada revisão, comparando a versão com a anterior.
WITH versoes AS (
  SELECT
    h.*,
    LAG(h.valor_meta) OVER (
      PARTITION BY h.unidade_id, h.marca_id, h.competencia
      ORDER BY h.versao
    ) AS valor_anterior
  FROM meta_historico h
)
SELECT
  u.unidade, m.marca,
  DATE_FORMAT(v.competencia, '%Y-%m') AS competencia,
  v.versao, v.valor_anterior,
  v.valor_meta AS valor_novo,
  ROUND(100 * (v.valor_meta / v.valor_anterior - 1), 1) AS variacao_pct,
  DATE(v.valida_de) AS valida_de
FROM versoes v
JOIN dim_unidade u USING (unidade_id)
JOIN dim_marca   m USING (marca_id)
WHERE v.versao > 1
ORDER BY v.valida_de, u.unidade, v.competencia, m.marca;
