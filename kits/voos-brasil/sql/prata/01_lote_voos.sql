-- Lote do mês, uma linha por etapa de voo. Fica separado da prata até passar pelas regras de qualidade.
CREATE OR REPLACE TABLE lote_voos AS
WITH tipado AS (
  SELECT
    empresa AS companhia, numero_voo, di, tipo_linha, origem, destino, situacao, _mes, _publicado_em,
    -- A fonte alterna dois formatos e às vezes traz fração de segundo. 'null' em texto vira NULL.
    date_trunc('MINUTE', coalesce(TRY_CAST(partida_prevista AS TIMESTAMP), try_to_timestamp(partida_prevista, 'dd/MM/yyyy HH:mm')) + INTERVAL 30 SECONDS) AS partida_prevista,
    date_trunc('MINUTE', coalesce(TRY_CAST(partida_real AS TIMESTAMP), try_to_timestamp(partida_real, 'dd/MM/yyyy HH:mm')) + INTERVAL 30 SECONDS)         AS partida_real,
    date_trunc('MINUTE', coalesce(TRY_CAST(chegada_prevista AS TIMESTAMP), try_to_timestamp(chegada_prevista, 'dd/MM/yyyy HH:mm')) + INTERVAL 30 SECONDS) AS chegada_prevista,
    date_trunc('MINUTE', coalesce(TRY_CAST(chegada_real AS TIMESTAMP), try_to_timestamp(chegada_real, 'dd/MM/yyyy HH:mm')) + INTERVAL 30 SECONDS)         AS chegada_real
  FROM bronze_voos
  WHERE _mes IN (SELECT mes FROM lote_meses)
),
numerado AS (
  SELECT
    *,
    concat_ws('|', companhia, numero_voo, di, origem, destino,
              date_format(coalesce(partida_prevista, partida_real), 'yyyy-MM-dd HH:mm')) AS id_voo,
    -- Quando o mesmo número voa duas vezes no dia, a fonte cruza as partidas previstas com as reais.
    -- Fica o par mais próximo; em voo repetido entre dois arquivos, vale o publicado por último.
    row_number() OVER (
      PARTITION BY companhia, numero_voo, di, origem, destino, coalesce(partida_prevista, partida_real)
      ORDER BY abs(unix_timestamp(partida_real) - unix_timestamp(partida_prevista)) NULLS LAST, _publicado_em DESC NULLS LAST, _mes DESC
    ) AS ordem
  FROM tipado
),
medido AS (
  SELECT *, CAST((unix_timestamp(partida_real) - unix_timestamp(partida_prevista)) / 60 AS INT) AS diferenca_min
  FROM numerado
  WHERE ordem = 1
)
SELECT
  id_voo, _mes AS mes_arquivo, companhia, numero_voo, di, tipo_linha, origem, destino,
  partida_prevista, partida_real, chegada_prevista, chegada_real, situacao,
  -- Partida mais de 2 horas antes do previsto é registro trocado, não adiantamento.
  CASE WHEN diferenca_min >= -120 THEN diferenca_min END                AS atraso_partida_min,
  CASE WHEN diferenca_min >= -120 THEN CAST(diferenca_min >= 15 AS INT) END AS partiu_atrasado,
  coalesce(diferenca_min < -120, false)                                 AS horario_trocado,
  -- Impressão do conteúdo: o MERGE só regrava o voo em que ela mudou.
  xxhash64(concat_ws('|', tipo_linha, situacao, coalesce(CAST(partida_real AS STRING), '-'),
           coalesce(CAST(chegada_prevista AS STRING), '-'), coalesce(CAST(chegada_real AS STRING), '-'))) AS impressao
FROM medido
