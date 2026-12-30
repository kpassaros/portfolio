-- O atraso do voo anterior da mesma aeronave no dia acompanha o atraso do voo seguinte?
-- A leitura é por faixa de hora porque os dois crescem ao longo do dia.
CREATE OR REPLACE TABLE ouro_efeito_domino AS
SELECT
  CASE
    WHEN hora_programada < 12 THEN '1. até 11h'
    WHEN hora_programada < 15 THEN '2. 12h às 14h'
    WHEN hora_programada < 18 THEN '3. 15h às 17h'
    ELSE '4. a partir das 18h'
  END AS faixa,
  count_if(anterior_atrasado = 0)                                               AS partidas_anterior_no_horario,
  round(100 * avg(CASE WHEN anterior_atrasado = 0 THEN partiu_atrasado END), 1) AS pct_anterior_no_horario,
  count_if(anterior_atrasado = 1)                                               AS partidas_anterior_atrasado,
  round(100 * avg(CASE WHEN anterior_atrasado = 1 THEN partiu_atrasado END), 1) AS pct_anterior_atrasado
FROM ouro_fato_voos
WHERE anterior_atrasado IS NOT NULL
GROUP BY 1
