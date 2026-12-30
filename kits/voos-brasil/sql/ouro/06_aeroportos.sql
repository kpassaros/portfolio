CREATE OR REPLACE TABLE ouro_aeroportos AS
SELECT v.aeroporto, a.iata, a.nome, a.cidade, a.estado, a.latitude, a.longitude, v.voos
FROM (SELECT origem AS aeroporto, count(*) AS voos FROM ouro_fato_voos GROUP BY origem) v
LEFT JOIN prata_aeroportos a ON a.aeroporto = v.aeroporto
