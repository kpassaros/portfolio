-- Quatro destinos do Caribe não estão no cadastro de origem. Eles entram na dimensão
-- marcados como não cadastrados, para que nenhum voo suma em um JOIN.
CREATE OR REPLACE TABLE ouro_dim_aeroporto AS
SELECT
  u.aeroporto,
  coalesce(a.nome, 'Não cadastrado na fonte') AS nome,
  a.latitude,
  a.longitude,
  a.aeroporto IS NOT NULL AS cadastrado
FROM (SELECT origem AS aeroporto FROM prata_voos UNION SELECT destino FROM prata_voos) u
LEFT JOIN prata_aeroportos a ON a.aeroporto = u.aeroporto
