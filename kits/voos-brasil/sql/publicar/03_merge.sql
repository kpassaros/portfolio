-- Voo novo entra, voo corrigido pela ANAC é atualizado e voo igual não é regravado.
MERGE INTO prata_voos p
USING lote_voos l
ON p.id_voo = l.id_voo
WHEN MATCHED AND p.impressao <> l.impressao THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *
