-- O que o lote muda na prata, contado antes do MERGE.
CREATE OR REPLACE TABLE lote_resumo AS
WITH entrada AS (
  SELECT
    l.mes_arquivo                        AS mes,
    count(*)                             AS voos_no_lote,
    count_if(p.id_voo IS NULL)           AS inseridos,
    count_if(p.impressao <> l.impressao) AS atualizados,
    count_if(p.impressao = l.impressao)  AS sem_mudanca
  FROM lote_voos l
  LEFT JOIN prata_voos p ON p.id_voo = l.id_voo
  GROUP BY l.mes_arquivo
),
saida AS (
  SELECT p.mes_arquivo AS mes, count(*) AS retirados
  FROM prata_voos p
  JOIN lote_meses m ON m.mes = p.mes_arquivo
  LEFT ANTI JOIN lote_voos l ON l.id_voo = p.id_voo
  GROUP BY p.mes_arquivo
),
publicacao AS (
  SELECT _mes AS mes, max(_publicado_em) AS publicado_pela_anac FROM bronze_voos GROUP BY _mes
)
SELECT e.*, coalesce(s.retirados, 0) AS retirados, b.publicado_pela_anac
FROM entrada e
LEFT JOIN saida s ON s.mes = e.mes
LEFT JOIN publicacao b ON b.mes = e.mes
