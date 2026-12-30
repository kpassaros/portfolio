---
kind: project
title: Production Performance Intelligence
projectType: Projeto de Dados & BI
summary: Estudo de produção farmacêutica que conecta volume, rendimento, perdas, lead time e OEE por linha e produto.
year: 2026
publishedAt: 2026-12-28
status: Estudo de caso
featured: false
publish: true
cover: projects/production-performance/cover.webp
technologies: [Power BI, DAX, HTML, CSS, JavaScript, CSV]
problem: Volume produzido, eficiência, perdas e lotes críticos costumam ficar em relatórios separados, o que dificulta enxergar a relação entre eles.
role: Análise do processo, modelo demonstrativo, definição dos indicadores e arquitetura reproduzível no Power BI.
solution: Uma jornada com quatro leituras sobre os mesmos lotes, comparáveis por linha, produto e mês, e um kit para reconstruir o modelo.
finalProduct: Acompanhamento de OEE e de rendimento da produção farmacêutica, implantado na Flukka Pharma com Power BI, Fabric, Power Automate, Power Apps e Excel.
results:
  - Visões de volume, rendimento, perdas e lead time sobre os mesmos filtros
  - Rendimento calculado pela soma do produzido sobre a soma do planejado
  - Acesso aos lotes por trás de cada indicador
  - Base e medidas DAX para calcular o OEE, com disponibilidade, performance e qualidade
  - Kit para Power BI com base, medidas DAX e tema
architecture: [Base de lotes em CSV, Regras de rendimento e perda, Medidas por linha e produto, Painel interativo, Kit Power BI]
demo: projects/production-performance/demo/index.html
links:
  - label: Abrir kit para Power BI
    url: https://github.com/kpassaros/portfolio/tree/main/kits/production-performance
    primary: true
---

## Um cuidado com médias

O rendimento de uma linha é a soma do que foi produzido dividida pela soma do planejado. A média simples dos percentuais de cada lote daria o mesmo peso a um lote pequeno e a um grande, e poderia inverter a comparação entre linhas.

## OEE sem média de médias

O OEE mostra quanto do tempo planejado virou produto bom. Ele multiplica três partes: disponibilidade, que desconta as paradas; performance, que compara o ritmo com a capacidade da linha; e qualidade, que desconta as perdas. Na base fictícia, 85,6% × 87,1% × 97,9% resultam em um OEE de 73,0%.

As linhas têm capacidades diferentes, então o cálculo converte os quilos em horas teóricas antes de somar. Assim, um lote curto não pesa o mesmo que um longo. As medidas estão no kit, e a demonstração desta página ainda não tem uma visão de OEE.

## Como reproduzir

O kit traz a base fictícia de 320 lotes, as medidas DAX e o tema. A demonstração desta página usa a mesma base e as mesmas regras em JavaScript.

## Limites

O processo é inspirado em aplicação real. Produtos, linhas, lotes, tempos, capacidades e indicadores são fictícios, e a classificação de risco já vem pronta na base, sem um modelo preditivo por trás.
