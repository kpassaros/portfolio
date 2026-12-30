-- O resultado fica registrado mesmo quando o lote é reprovado.
INSERT INTO qualidade_historico
SELECT m.lote, q.regra, q.severidade, q.linhas_afetadas, q.linhas_avaliadas, q.situacao, current_timestamp()
FROM qualidade_lote q
CROSS JOIN (
  SELECT CASE WHEN min(mes) = max(mes) THEN min(mes) ELSE concat(min(mes), ' a ', max(mes)) END AS lote
  FROM lote_meses
) m
