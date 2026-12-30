-- Prata: tipos corretos, uma linha por registro e motivo para tudo o que ficou de fora.
-- A bronze chega toda em texto, de propósito: um valor ruim não pode derrubar a carga.

CREATE OR REPLACE TABLE credito.prata_clientes AS
SELECT
  codigo,
  TRIM(nome) AS nome,
  -- O mesmo segmento chega como "VAREJO", "varejo" e " Varejo ".
  CASE LOWER(TRIM(segmento))
    WHEN 'varejo' THEN 'Varejo' WHEN 'distribuição' THEN 'Distribuição' WHEN 'indústria' THEN 'Indústria'
    WHEN 'serviços' THEN 'Serviços' WHEN 'construção' THEN 'Construção' ELSE 'Não informado' END AS segmento,
  CASE LOWER(TRIM(regiao))
    WHEN 'sudeste' THEN 'Sudeste' WHEN 'sul' THEN 'Sul' WHEN 'nordeste' THEN 'Nordeste'
    WHEN 'centro-oeste' THEN 'Centro-Oeste' WHEN 'norte' THEN 'Norte' ELSE 'Não informado' END AS regiao,
  SAFE_CAST(cliente_desde AS DATE) AS cliente_desde,
  SAFE_CAST(limite AS NUMERIC) AS limite
FROM credito.bronze_clientes
WHERE TRUE
-- Vale a carga mais recente de cada cliente.
QUALIFY ROW_NUMBER() OVER (PARTITION BY codigo ORDER BY carga DESC) = 1;

CREATE OR REPLACE TABLE credito.prata_titulos_avaliados AS
WITH lidos AS (
  SELECT
    numero,
    cliente,
    COALESCE(SAFE.PARSE_DATE('%Y-%m-%d', emissao), SAFE.PARSE_DATE('%d/%m/%Y', emissao)) AS emissao,
    COALESCE(SAFE.PARSE_DATE('%Y-%m-%d', vencimento), SAFE.PARSE_DATE('%d/%m/%Y', vencimento)) AS vencimento,
    -- "1.234,56" e "1234.56" são o mesmo valor. Só troca os sinais quando há vírgula.
    SAFE_CAST(IF(STRPOS(valor, ',') > 0, REPLACE(REPLACE(valor, '.', ''), ',', '.'), valor) AS NUMERIC) AS valor
  FROM credito.bronze_titulos
  WHERE TRUE
  QUALIFY ROW_NUMBER() OVER (PARTITION BY numero ORDER BY carga DESC) = 1
)
SELECT
  l.*,
  CASE
    WHEN c.codigo IS NULL THEN 'Cliente não cadastrado'
    WHEN l.emissao IS NULL OR l.vencimento IS NULL THEN 'Data inválida'
    WHEN l.vencimento < l.emissao THEN 'Vencimento antes da emissão'
    WHEN l.valor IS NULL OR l.valor <= 0 THEN 'Valor inválido'
  END AS motivo
FROM lidos AS l
LEFT JOIN credito.prata_clientes AS c ON c.codigo = l.cliente;

CREATE OR REPLACE TABLE credito.prata_titulos AS
SELECT numero, cliente, emissao, vencimento, valor
FROM credito.prata_titulos_avaliados
WHERE motivo IS NULL;

CREATE OR REPLACE TABLE credito.prata_pagamentos AS
SELECT
  p.titulo,
  COALESCE(SAFE.PARSE_DATE('%Y-%m-%d', p.pago_em), SAFE.PARSE_DATE('%d/%m/%Y', p.pago_em)) AS pago_em
FROM credito.bronze_pagamentos AS p
INNER JOIN credito.prata_titulos AS t ON t.numero = p.titulo
WHERE TRUE
QUALIFY ROW_NUMBER() OVER (PARTITION BY p.titulo ORDER BY p.carga DESC) = 1;

CREATE OR REPLACE TABLE credito.prata_rejeitados AS
SELECT 'titulos' AS origem, numero AS chave, motivo
FROM credito.prata_titulos_avaliados
WHERE motivo IS NOT NULL
UNION ALL
SELECT DISTINCT 'pagamentos', p.titulo, 'Pagamento sem título'
FROM credito.bronze_pagamentos AS p
LEFT JOIN credito.prata_titulos AS t ON t.numero = p.titulo
WHERE t.numero IS NULL;
