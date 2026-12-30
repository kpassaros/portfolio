-- Recorte de análise: voo doméstico regular (tipo de linha N) com partida prevista.
CREATE OR REPLACE TABLE ouro_fato_voos AS
SELECT
  v.id_voo,
  to_date(v.partida_prevista)                 AS data_voo,
  date_format(v.partida_prevista, 'yyyy-MM')  AS mes,
  hour(v.partida_prevista)                    AS hora,
  v.partida_prevista,
  v.companhia,
  -- Só quem tem operação doméstica relevante aparece pelo nome.
  coalesce(c.nome, 'Outras')                  AS companhia_nome,
  v.numero_voo, v.origem, v.destino, v.situacao,
  v.atraso_partida_min, v.partiu_atrasado,
  CAST((unix_timestamp(v.chegada_prevista) - unix_timestamp(v.partida_prevista)) / 60 AS INT) AS duracao_prevista_min
FROM prata_voos v
LEFT JOIN bronze_companhias c ON c.companhia = v.companhia
WHERE v.tipo_linha = 'N' AND v.partida_prevista IS NOT NULL
  -- O arquivo de um mês traz alguns voos do vizinho. Mês que ainda não foi carregado fica de fora.
  AND date_format(v.partida_prevista, 'yyyy-MM') IN (SELECT mes FROM controle_cargas)
