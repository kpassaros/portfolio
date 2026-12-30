CREATE OR REPLACE TABLE prata_aeronaves AS
SELECT
  tailnum                   AS matricula,
  TRY_CAST(year AS INT)     AS ano_fabricacao,
  manufacturer              AS fabricante,
  model                     AS modelo,
  TRY_CAST(seats AS INT)    AS assentos
FROM bronze_aeronaves
