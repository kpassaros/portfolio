---
kind: project
title: Documentation Hub
projectType: Governança de Dados
summary: Catálogo pesquisável de campos, KPIs, regras e tabelas, com a linhagem que mostra de onde cada número vem e o que precisa de revisão quando algo muda.
year: 2026
publishedAt: 2026-12-28
status: Estudo de caso
featured: false
publish: true
cover: projects/documentation-hub/cover.webp
technologies: [JavaScript, HTML, CSS, JSON, CSV, Node.js, GitHub Actions]
problem: Definições de campos e KPIs costumam ficar em arquivos soltos. Quem lê o painel não sabe como o número foi calculado, e quem altera uma regra não sabe quais indicadores ela afeta.
role: Modelo do catálogo, redação das definições, mapeamento da linhagem, interface de consulta e conferência automática com a base.
solution: Um catálogo único da base financeira do CashFlow Intelligence, com busca, fórmula, origem e impacto de cada item, conferido com os dados a cada alteração do portfólio.
results:
  - 32 itens documentados, entre 6 KPIs, 5 regras, 14 campos e 7 tabelas
  - Linhagem navegável nos dois sentidos, da base bruta ao KPI
  - Lista do que revisar quando um campo ou uma regra muda
  - Conferência que bloqueia a validação do site se o catálogo divergir da base
architecture: [Base e dicionário em CSV, Catálogo em JSON, Conferência em Node.js, Validação no GitHub Actions, Consulta no navegador]
demo: projects/documentation-hub/demo/index.html
links:
  - label: Ver a conferência no GitHub
    url: https://github.com/kpassaros/portfolio/blob/main/scripts/check-catalog.mjs
    primary: true
  - label: Ver a base documentada
    url: https://github.com/kpassaros/portfolio/tree/main/kits/cashflow-intelligence/datastudio-kit
---

## Um KPI, duas respostas

“Taxa de atraso” parece uma definição óbvia. Na base deste estudo, 11,4% dos pagamentos feitos saíram depois do vencimento. Somando os títulos vencidos que ainda não foram pagos, sobre todos os movimentos, a taxa vai a 19,3%. As duas contas estão certas e respondem a perguntas diferentes. O catálogo registra qual delas o indicador usa e o que ficou de fora.

## O que apareceu ao documentar

- Nove pagamentos têm data fora da tabela de calendário. Em um relacionamento por data de pagamento, ficariam sem mês.
- O centro de custo é obrigatório no dicionário, mas 53 linhas da base bruta chegam sem ele.
- O status depende do dia em que o tratamento roda, porque um título sem pagamento vira vencido com o tempo.

## Documentação que não envelhece em silêncio

Cada item declara apenas de onde vem. O sentido inverso e o impacto são calculados, então não há uma segunda lista para manter. A cada alteração proposta no portfólio, um script recalcula os números em destaque e compara campos e tipos com a base. Se um campo novo não estiver documentado ou um valor não bater, a validação falha.

## Do protótipo ao produto

Este estudo de caso é o protótipo: testa o modelo do catálogo, a busca e a leitura de impacto sobre uma base fictícia. A aplicação final prevista é o Baldrame, onde cada projeto de dados poderá ter a própria documentação. Essa etapa ainda está em planejamento.

## Limites

A base é fictícia e o catálogo cobre o kit reproduzível do CashFlow Intelligence, não todas as tabelas do painel publicado. A conferência garante números, campos e vínculos existentes; a clareza dos textos e a escolha dos vínculos ainda dependem de revisão humana. O estudo não mede adoção nem ganho de tempo.
