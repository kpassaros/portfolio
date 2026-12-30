CREATE TABLE IF NOT EXISTS controle_cargas (
  mes STRING, voos_no_lote BIGINT, inseridos BIGINT, atualizados BIGINT, sem_mudanca BIGINT, retirados BIGINT,
  publicado_pela_anac DATE, carregado_em TIMESTAMP
)
