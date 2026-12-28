-- Classifica cada linha recebida. A primeira regra violada vira o motivo.
INSERT INTO carga_item
  (carga_id, linha, unidade_id, marca_id, competencia, valor_meta, situacao, motivo)
WITH conferida AS (
  SELECT
    s.carga_id, s.linha, u.unidade_id, m.marca_id, s.competencia, s.valor_meta,
    CASE
      WHEN u.unidade_id IS NULL THEN 'Unidade fora do cadastro'
      WHEN m.marca_id   IS NULL THEN 'Marca fora do cadastro'
      WHEN s.competencia NOT REGEXP '^20[0-9]{2}-(0[1-9]|1[0-2])$' THEN 'Competência inválida'
      WHEN s.valor_meta  NOT REGEXP '^[0-9]+([.][0-9]{1,2})?$'     THEN 'Valor inválido'
      WHEN COUNT(*) OVER (PARTITION BY u.unidade_id, m.marca_id, s.competencia) > 1
        THEN 'Chave repetida no arquivo'
    END AS motivo
  FROM stg_meta s
  LEFT JOIN dim_unidade u ON u.unidade = TRIM(s.unidade)
  LEFT JOIN dim_marca   m ON m.marca   = TRIM(s.marca)
  WHERE s.carga_id = @carga_id
)
SELECT
  carga_id, linha, unidade_id, marca_id,
  IF(motivo IS NULL, CAST(CONCAT(competencia, '-01') AS DATE), NULL),
  IF(motivo IS NULL, CAST(valor_meta AS DECIMAL(14,2)), NULL),
  IF(motivo IS NULL, 'VALIDO', 'REJEITADO'),
  motivo
FROM conferida;
