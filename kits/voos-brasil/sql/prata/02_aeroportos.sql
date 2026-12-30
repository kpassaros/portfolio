CREATE OR REPLACE TABLE prata_aeroportos AS
SELECT
  aeroporto, nullif(iata, '') AS iata, nome, cidade, estado, pais, latitude, longitude
FROM bronze_aeroportos
