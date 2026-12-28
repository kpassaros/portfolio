-- Toda linha recebida precisa ter destino, e todo destino gravável precisa ter versão.
WITH recebida AS (
  SELECT carga_id, COUNT(*) AS linhas FROM stg_meta GROUP BY carga_id
), destino AS (
  SELECT
    carga_id,
    SUM(situacao = 'INCLUIDO')   AS incluidas,
    SUM(situacao = 'ATUALIZADO') AS atualizadas,
    SUM(situacao = 'MANTIDO')    AS mantidas,
    SUM(situacao = 'REJEITADO')  AS rejeitadas
  FROM carga_item
  GROUP BY carga_id
), gravada AS (
  SELECT carga_id, COUNT(*) AS versoes FROM meta_historico GROUP BY carga_id
)
SELECT
  c.carga_id, c.arquivo, r.linhas AS recebidas,
  d.incluidas, d.atualizadas, d.mantidas, d.rejeitadas,
  COALESCE(g.versoes, 0) AS versoes_gravadas,
  IF(
    r.linhas = d.incluidas + d.atualizadas + d.mantidas + d.rejeitadas
    AND COALESCE(g.versoes, 0) = d.incluidas + d.atualizadas,
    'Fechou', 'Divergente'
  ) AS conferencia
FROM carga c
LEFT JOIN recebida r USING (carga_id)
LEFT JOIN destino  d USING (carga_id)
LEFT JOIN gravada  g USING (carga_id)
ORDER BY c.carga_id;
