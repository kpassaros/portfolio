# Kits dos cases

Bases, medidas e scripts para reproduzir os cases publicados.

| Kit | Conteúdo |
| --- | --- |
| `atrasos-aereos/` | Pipeline em SQL e PySpark para Databricks, testes e resultados, com dados públicos reais |
| `cashflow-intelligence/` | Apps Script, base bruta e tratada, dimensões e guia do DataStudio |
| `central-chamados-sla/` | Base de 240 chamados |
| `credito-e-risco/` | Gerador em Python da base de 240 clientes e exemplo de tratamento em SQL para o BigQuery |
| `operations-command-center/` | Base de 180 itens, medidas DAX e tema para Power BI |
| `production-performance/` | Base de 320 lotes, medidas DAX e tema para Power BI |

Só `atrasos-aereos/` usa dados reais; as outras bases são fictícias. O `data.js` dele é gerado por `node scripts/atrasos-aereos-demo.mjs`.

A base de `credito-e-risco/` sai direto do gerador, com semente fixa. Os CSVs em `bigquery/bruto/` são uma versão com defeitos de propósito, só para o exemplo em SQL.

As demonstrações em `public/projects/*/demo/data.js` são cópias destas bases. Ao alterar um CSV, atualize a cópia: `npm run audit` falha se as duas forem diferentes.
