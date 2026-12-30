-- Voo que a ANAC tirou do mês, ou cujo horário previsto mudou, sai da prata para não contar em dobro.
MERGE INTO prata_voos p
USING (
  SELECT v.id_voo
  FROM prata_voos v
  JOIN lote_meses m ON m.mes = v.mes_arquivo
  LEFT ANTI JOIN lote_voos l ON l.id_voo = v.id_voo
) r
ON p.id_voo = r.id_voo
WHEN MATCHED THEN DELETE
