-- Regras aplicadas ao lote, antes de ele entrar na prata. Cada uma conta as linhas fora do esperado.
-- Regra bloqueante com qualquer linha interrompe a carga; regra de aviso registra a lacuna e segue.
CREATE OR REPLACE TABLE qualidade_lote AS
WITH bruto AS (
  SELECT * FROM bronze_voos WHERE _mes IN (SELECT mes FROM lote_meses)
),
medidas AS (
  SELECT 'B1 voo tem companhia, número, origem e destino' AS regra, 'bloqueia' AS severidade,
         count_if(companhia IS NULL OR numero_voo IS NULL OR origem IS NULL OR destino IS NULL) AS linhas_afetadas,
         count(*) AS linhas_avaliadas
  FROM lote_voos
  UNION ALL
  SELECT 'B2 id do voo é único', 'bloqueia', count(*) - count(DISTINCT id_voo), count(*) FROM lote_voos
  UNION ALL
  SELECT 'B3 situação é realizado ou cancelado', 'bloqueia',
         count_if(situacao IS NULL OR situacao NOT IN ('REALIZADO', 'CANCELADO')), count(*)
  FROM lote_voos
  UNION ALL
  SELECT 'B4 voo realizado tem partida real', 'bloqueia',
         count_if(situacao = 'REALIZADO' AND partida_real IS NULL), count(*)
  FROM lote_voos
  UNION ALL
  SELECT 'B5 voo pertence ao mês do arquivo ou a um dia vizinho', 'bloqueia',
         count_if(abs(datediff(coalesce(partida_prevista, partida_real), to_date(concat(mes_arquivo, '-15')))) > 18), count(*)
  FROM lote_voos
  UNION ALL
  -- Mês pela metade distorce tudo o que vem depois.
  SELECT 'B6 mês tem voo em todos os dias', 'bloqueia',
         sum(dias_no_mes - dias_com_voo), sum(dias_no_mes)
  FROM (
    SELECT mes_arquivo, day(last_day(to_date(concat(mes_arquivo, '-01')))) AS dias_no_mes,
           count(DISTINCT CASE WHEN date_format(partida_prevista, 'yyyy-MM') = mes_arquivo THEN to_date(partida_prevista) END) AS dias_com_voo
    FROM lote_voos GROUP BY mes_arquivo
  )
  UNION ALL
  SELECT 'A1 linha repetida ou cruzada na fonte', 'avisa',
         (SELECT count(*) FROM bruto) - (SELECT count(*) FROM lote_voos), (SELECT count(*) FROM bruto)
  UNION ALL
  SELECT 'A2 voo tem partida prevista', 'avisa', count_if(partida_prevista IS NULL), count(*) FROM lote_voos
  UNION ALL
  SELECT 'A3 partida não ocorre mais de 2 horas antes do previsto', 'avisa', count_if(horario_trocado), count(*) FROM lote_voos
  UNION ALL
  SELECT 'A4 aeroporto existe no cadastro', 'avisa',
         count_if(o.aeroporto IS NULL OR d.aeroporto IS NULL), count(*)
  FROM lote_voos v
  LEFT JOIN prata_aeroportos o ON o.aeroporto = v.origem
  LEFT JOIN prata_aeroportos d ON d.aeroporto = v.destino
)
SELECT
  *,
  CASE
    WHEN linhas_afetadas = 0     THEN 'OK'
    WHEN severidade = 'bloqueia' THEN 'REPROVADA'
    ELSE 'AVISO'
  END AS situacao
FROM medidas
