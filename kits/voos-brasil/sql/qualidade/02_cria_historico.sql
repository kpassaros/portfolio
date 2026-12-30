CREATE TABLE IF NOT EXISTS qualidade_historico (
  lote STRING, regra STRING, severidade STRING, linhas_afetadas BIGINT, linhas_avaliadas BIGINT,
  situacao STRING, verificado_em TIMESTAMP
)
