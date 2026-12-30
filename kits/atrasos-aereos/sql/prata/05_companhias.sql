CREATE OR REPLACE TABLE prata_companhias AS
SELECT carrier AS companhia, name AS nome
FROM bronze_companhias
