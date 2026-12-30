-- Só depois do MERGE o mês conta como carregado. É daqui que o job sabe qual é o próximo.
INSERT INTO controle_cargas
SELECT mes, voos_no_lote, inseridos, atualizados, sem_mudanca, retirados, publicado_pela_anac, current_timestamp()
FROM lote_resumo
