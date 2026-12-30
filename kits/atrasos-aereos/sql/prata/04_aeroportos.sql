CREATE OR REPLACE TABLE prata_aeroportos AS
SELECT
  faa                       AS aeroporto,
  name                      AS nome,
  TRY_CAST(lat AS DOUBLE)   AS latitude,
  TRY_CAST(lon AS DOUBLE)   AS longitude
FROM bronze_aeroportos
