# Kits dos cases

Bases, medidas e scripts para reproduzir os cases publicados.

| Kit | Conteúdo |
| --- | --- |
| `atrasos-aereos/` | Pipeline em SQL e PySpark para Databricks, testes e resultados, com dados públicos reais |
| `voos-brasil/` | Carga mensal dos voos da ANAC, previsão com MLflow e painel no Databricks Apps |
| `cashflow-intelligence/` | Apps Script, base bruta e tratada, dimensões e guia do DataStudio |
| `central-chamados-sla/` | Base de 240 chamados |
| `operations-command-center/` | Base de 180 itens, medidas DAX e tema para Power BI |
| `production-performance/` | Base de 320 lotes, medidas DAX e tema para Power BI |

Só `atrasos-aereos/` e `voos-brasil/` usam dados reais; as outras bases são fictícias. O `data.js` dele é gerado por `node scripts/atrasos-aereos-demo.mjs`.

As demais demonstrações em `public/projects/*/demo/data.js` são cópias destas bases. Ao alterar um CSV, atualize a cópia: `npm run audit` falha se as duas forem diferentes.
