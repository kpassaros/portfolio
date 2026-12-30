---
kind: project
title: Central de Chamados & SLA
projectType: Automação & Dados
summary: Leitura única de volume, prazo e recorrência para uma central de solicitações internas, com demonstração interativa.
year: 2026
publishedAt: 2026-12-28
status: Estudo de caso
featured: false
publish: true
cover: projects/central-chamados-sla/cover.webp
technologies: [Notion, HTML, CSS, JavaScript, CSV]
problem: Solicitações que chegam por vários canais dificultam priorizar, acompanhar prazos e perceber o que se repete.
role: Mapeamento do processo, estruturação da base no Notion, definição de categorias e indicadores e desenho da experiência analítica.
solution: Canal único com registro rastreável e um painel que separa três perguntas, onde está a demanda, o que cumpre o prazo e o que volta a acontecer.
finalProduct: Central de chamados implantada na Flukka Pharma com o Notion, que reuniu em um canal único as solicitações que chegavam por WhatsApp e Teams.
results:
  - Demonstração com quatro visões e filtros por categoria, prioridade, status e unidade
  - Cumprimento de SLA calculado somente sobre chamados concluídos
  - Visão de recorrência para separar atendimento de correção na causa
  - Base fictícia de 240 chamados disponível para reprodução
architecture: [Canal único, Base de chamados, Categorias e metas de SLA, Indicadores, Painel interativo]
demo: projects/central-chamados-sla/demo/index.html
links:
  - label: Baixar a base no GitHub
    url: https://github.com/kpassaros/portfolio/tree/main/kits/central-chamados-sla
    primary: true
---

## Três perguntas, três leituras

Volume, prazo e recorrência pedem decisões diferentes. Volume orienta a distribuição do time. Prazo mostra quais filas precisam de atenção. Recorrência indica onde vale corrigir a causa em vez de atender mais rápido.

## Uma escolha de cálculo

O percentual dentro do SLA considera apenas chamados concluídos. Um chamado ainda aberto pode estar no prazo hoje e estourar amanhã, então somá-lo ao resultado deixaria o indicador melhor do que a operação.

## Limites

O estudo parte de uma necessidade real, mas chamados, responsáveis, unidades e metas da demonstração são fictícios. Os números não representam o desempenho de nenhuma empresa.
