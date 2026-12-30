---
kind: project
title: Operations Command Center
projectType: Projeto de Dados & BI
summary: Central de demandas e desenvolvimentos de uma equipe de tecnologia, que mostra como a capacidade se divide entre sustentar, melhorar e mudar.
year: 2026
publishedAt: 2026-12-28
status: Estudo de caso
featured: false
publish: true
cover: projects/operations-command-center/cover.webp
technologies: [Power BI, DAX, HTML, CSS, JavaScript, CSV]
problem: Chamados, projetos e tarefas disputam a mesma capacidade sem uma leitura consolidada que ajude a priorizar.
role: Arquitetura do modelo, definição de indicadores, experiência executiva e kit para reprodução no Power BI.
solution: Painel organizado pelos pilares Run, Improve e Change, medido em horas de esforço, com risco, trabalho em andamento e fila na mesma tela.
finalProduct: Central de demandas e desenvolvimentos da equipe, implantada na Flukka Pharma com o Notion. Hoje a mesma ideia continua no Baldrame.
results:
  - Cinco visões, da leitura executiva à base analítica
  - Capacidade medida em horas, não apenas em quantidade de itens
  - Filtros por pilar, categoria, prioridade, status e risco
  - Medidas de horas em aberto por pessoa, para equilibrar a fila da equipe
  - Kit para Power BI com base, medidas DAX e tema
architecture: [Base de demandas em CSV, Classificação Run / Improve / Change, Medidas de capacidade e risco, Painel executivo, Kit Power BI]
demo: projects/operations-command-center/demo/index.html
links:
  - label: Abrir kit para Power BI
    url: https://github.com/kpassaros/portfolio/tree/main/kits/operations-command-center
    primary: true
---

## Por que Run, Improve e Change

A contagem de demandas esconde o tamanho do trabalho. Ao separar as horas em sustentar a operação, melhorar o que existe e mudar o negócio, a conversa deixa de ser sobre quantos itens estão abertos e passa a ser sobre onde a capacidade está sendo gasta.

## A fila de cada pessoa

A central também serve a quem desenvolve. Cada item tem um responsável, e o kit mede as horas em aberto de cada pessoa. Na base fictícia, duas pessoas têm nove itens abertos cada, mas uma soma 321 horas e a outra, 398. A contagem de itens esconderia essa diferença.

## Como reproduzir

O kit traz a base fictícia de 180 itens, as medidas DAX e o tema. A demonstração desta página foi feita em HTML e JavaScript sobre a mesma base, para funcionar sem licença nem login.

## Limites

Base e indicadores são 100% fictícios. O painel não estima capacidade disponível, porque a base não registra o tamanho do time.
