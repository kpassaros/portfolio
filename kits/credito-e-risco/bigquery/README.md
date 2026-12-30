# Crédito e Risco no BigQuery

Exemplo de como a base deste case seria tratada em um banco na nuvem: do arquivo bruto até as tabelas que respondem às perguntas do painel. **O aplicativo do site não consulta o BigQuery.** Ele usa a base própria, em `public/projects/credito-e-risco/demo/dados.js`.

Todos os dados são fictícios.

**Situação:** o SQL foi testado localmente, traduzido para DuckDB. Ainda não foi executado no BigQuery.

## Camadas

| Camada | Arquivo | O que faz |
| --- | --- | --- |
| Bronze | `bruto/*.csv` | Clientes, títulos e pagamentos em texto, com repetições, datas e valores em dois formatos, correções de carga e registros inválidos |
| Prata | `sql/01_prata.sql` | Converte os tipos, fica com a carga mais recente e separa os rejeitados com o motivo |
| Ouro | `sql/02_ouro.sql` | Títulos com atraso calculado, caminho do dinheiro, carteira mensal e safras |
| Conferência | `sql/03_conferir.sql` | Compara o resultado com os números do aplicativo |

A nota de risco e o simulador ficam no aplicativo e não fazem parte deste exemplo.

## Como rodar no BigQuery

Pensado para o modo gratuito, sem cartão (sandbox): o SQL só cria tabelas a partir de consultas, sem `INSERT`, `UPDATE` ou `DELETE`, que esse modo não aceita.

1. Entre em <https://console.cloud.google.com/bigquery> e crie um projeto, se ainda não tiver um.
2. Crie um conjunto de dados chamado `credito`.
3. Dentro dele, crie três tabelas pela opção de enviar arquivo, com formato CSV:

   | Arquivo | Nome da tabela | Esquema |
   | --- | --- | --- |
   | `bruto/clientes.csv` | `bronze_clientes` | `bruto/clientes.esquema.json` |
   | `bruto/titulos.csv` | `bronze_titulos` | `bruto/titulos.esquema.json` |
   | `bruto/pagamentos.csv` | `bronze_pagamentos` | `bruto/pagamentos.esquema.json` |

   Deixe a detecção automática **desligada**, cole o conteúdo do arquivo de esquema em "Editar como texto" e, nas opções avançadas, informe **1** linha de cabeçalho a pular. Tudo entra como texto de propósito: quem decide o tipo é a camada prata.
4. Abra uma consulta nova, cole `sql/01_prata.sql` inteiro e execute. Repita com `02_ouro.sql` e `03_conferir.sql`.
5. A última consulta deve mostrar seis linhas, todas com `ok`.

No modo gratuito, as tabelas expiram em 60 dias. Para recriar, repita os passos 3 a 5.

## Como testar localmente

```bash
pip install duckdb sqlglot
python gerar_bruto.py          # refaz os arquivos brutos, sempre iguais
node resultados_do_app.mjs     # grava os números do aplicativo
python testar.py               # roda o SQL e compara linha a linha
```

O teste local confere a regra. Diferenças de ambiente só aparecem na execução no BigQuery.
