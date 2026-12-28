-- Estrutura da demonstração. Apaga e recria somente o banco governanca_comercial_demo.
DROP DATABASE IF EXISTS governanca_comercial_demo;
CREATE DATABASE governanca_comercial_demo
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE governanca_comercial_demo;

CREATE TABLE dim_unidade (
  unidade_id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  unidade    VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE dim_marca (
  marca_id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca    VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE carga (
  carga_id    INT UNSIGNED PRIMARY KEY,
  arquivo     VARCHAR(80) NOT NULL,
  recebida_em DATETIME    NOT NULL
);

-- Cópia fiel do arquivo: tudo entra como texto, inclusive o que está errado.
CREATE TABLE stg_meta (
  carga_id    INT UNSIGNED NOT NULL,
  linha       INT UNSIGNED NOT NULL,
  unidade     VARCHAR(120) NOT NULL,
  marca       VARCHAR(120) NOT NULL,
  competencia VARCHAR(20) NOT NULL,
  valor_meta  VARCHAR(40) NOT NULL,
  PRIMARY KEY (carga_id, linha),
  FOREIGN KEY (carga_id) REFERENCES carga (carga_id)
);

-- O destino de cada linha recebida. Nenhuma linha some sem explicação.
CREATE TABLE carga_item (
  carga_id    INT UNSIGNED NOT NULL,
  linha       INT UNSIGNED NOT NULL,
  unidade_id  SMALLINT UNSIGNED,
  marca_id    SMALLINT UNSIGNED,
  competencia DATE,
  valor_meta  DECIMAL(14,2),
  situacao    ENUM('VALIDO', 'REJEITADO', 'INCLUIDO', 'ATUALIZADO', 'MANTIDO') NOT NULL,
  motivo      VARCHAR(60),
  PRIMARY KEY (carga_id, linha),
  FOREIGN KEY (carga_id, linha) REFERENCES stg_meta (carga_id, linha)
);

-- Uma linha por versão da meta. valida_ate nulo indica a versão vigente.
CREATE TABLE meta_historico (
  unidade_id  SMALLINT UNSIGNED NOT NULL,
  marca_id    SMALLINT UNSIGNED NOT NULL,
  competencia DATE              NOT NULL,
  versao      SMALLINT UNSIGNED NOT NULL,
  valor_meta  DECIMAL(14,2)     NOT NULL,
  valida_de   DATETIME          NOT NULL,
  valida_ate  DATETIME,
  carga_id    INT UNSIGNED      NOT NULL,
  vigente     TINYINT GENERATED ALWAYS AS (IF(valida_ate IS NULL, 1, NULL)) STORED,
  PRIMARY KEY (unidade_id, marca_id, competencia, versao),
  -- O banco recusa duas versões vigentes para a mesma chave.
  UNIQUE KEY uk_uma_vigente (unidade_id, marca_id, competencia, vigente),
  FOREIGN KEY (unidade_id) REFERENCES dim_unidade (unidade_id),
  FOREIGN KEY (marca_id)   REFERENCES dim_marca (marca_id),
  FOREIGN KEY (carga_id)   REFERENCES carga (carga_id),
  CHECK (valor_meta > 0)
);

CREATE TABLE venda (
  unidade_id  SMALLINT UNSIGNED NOT NULL,
  marca_id    SMALLINT UNSIGNED NOT NULL,
  competencia DATE              NOT NULL,
  valor_venda DECIMAL(14,2)     NOT NULL,
  PRIMARY KEY (unidade_id, marca_id, competencia),
  FOREIGN KEY (unidade_id) REFERENCES dim_unidade (unidade_id),
  FOREIGN KEY (marca_id)   REFERENCES dim_marca (marca_id)
);
