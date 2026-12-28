-- Encerra a versão anterior e grava a nova na mesma transação.
START TRANSACTION;

UPDATE meta_historico h
JOIN carga_item i
  ON  i.unidade_id  = h.unidade_id
  AND i.marca_id    = h.marca_id
  AND i.competencia = h.competencia
JOIN carga c ON c.carga_id = i.carga_id
SET h.valida_ate = c.recebida_em
WHERE i.carga_id = @carga_id
  AND i.situacao = 'ATUALIZADO'
  AND h.vigente  = 1;

INSERT INTO meta_historico
  (unidade_id, marca_id, competencia, versao, valor_meta, valida_de, carga_id)
SELECT
  i.unidade_id, i.marca_id, i.competencia,
  COALESCE(MAX(h.versao), 0) + 1,
  i.valor_meta, c.recebida_em, i.carga_id
FROM carga_item i
JOIN carga c ON c.carga_id = i.carga_id
LEFT JOIN meta_historico h
  ON  h.unidade_id  = i.unidade_id
  AND h.marca_id    = i.marca_id
  AND h.competencia = i.competencia
WHERE i.carga_id = @carga_id
  AND i.situacao IN ('INCLUIDO', 'ATUALIZADO')
GROUP BY i.unidade_id, i.marca_id, i.competencia, i.valor_meta, c.recebida_em, i.carga_id;

COMMIT;
