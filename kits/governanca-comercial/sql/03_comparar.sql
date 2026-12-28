-- Compara as linhas válidas com a versão vigente da mesma chave.
UPDATE carga_item i
LEFT JOIN meta_historico h
  ON  h.unidade_id  = i.unidade_id
  AND h.marca_id    = i.marca_id
  AND h.competencia = i.competencia
  AND h.vigente     = 1
SET i.situacao = CASE
  WHEN h.versao IS NULL            THEN 'INCLUIDO'
  WHEN h.valor_meta = i.valor_meta THEN 'MANTIDO'
  ELSE 'ATUALIZADO'
END
WHERE i.carga_id = @carga_id
  AND i.situacao = 'VALIDO';
