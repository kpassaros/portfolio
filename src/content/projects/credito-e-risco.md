---
kind: project
title: Crédito e Risco
projectType: Projeto de Dados & BI
summary: Aplicativo de crédito e inadimplência que dá uma nota de risco a cada cliente, prevê quanto vai entrar e simula a política de vendas a prazo.
year: 2026
publishedAt: 2026-12-30
status: Estudo de caso
featured: false
publish: true
cover: projects/credito-e-risco/cover.webp
technologies: [Python, NumPy, JavaScript, HTML, CSS, SVG]
problem: Um relatório de inadimplência mostra o que já atrasou, mas não diz quem deve atrasar, quanto ainda volta nem o que mudaria com outra regra de crédito.
role: Desenho da análise, regras de negócio, modelo de risco, base demonstrativa e construção do aplicativo.
solution: Seis telas ligadas entre si, da visão geral até a ficha de cada cliente, com nota de risco, safras, previsão de recebimento e um simulador de política de crédito.
results:
  - Caminho do dinheiro com porcentagem, valor e clientes em cada etapa do atraso
  - Nota de A a D por cliente, com o que pesou nela e um limite sugerido
  - Previsão de recebimento para 12 semanas, pelo comportamento de cada nota
  - Simulador que compara vendas recusadas e perdas evitadas a cada corte de risco
architecture: [Gerador da base em Python, Regras de carteira e atraso, Regressão logística, Nota e perda esperada, Aplicativo interativo]
demo: projects/credito-e-risco/demo/index.html
links:
  - label: Abrir gerador da base
    url: https://github.com/kpassaros/portfolio/tree/main/kits/credito-e-risco
    primary: true
---

## Como a nota é calculada

O modelo estima a chance de um cliente passar de 60 dias de atraso nos títulos que vencem nos 90 dias seguintes. Ele usa o atraso médio recente, o maior atraso em aberto, o uso do limite, o tempo de relacionamento e o ritmo de compra. Cada avaliação só enxerga o que já se sabia naquele dia.

O teste usa meses que ficaram fora do treino. Neles, o modelo separou bem bons e maus pagadores (AUC de 0,83, em que 0,50 é sorteio e 1,00 é perfeito).

## Por onde começar

1. Na visão geral, clique em uma etapa do caminho do dinheiro para ver a situação de hoje e a ação sugerida.
2. Abra um cliente e simule como fica a nota se ele pagar o que deve.
3. Em Política, mude o corte de risco e a margem e veja o efeito no resultado.

## Limites

Clientes, títulos e valores são fictícios, gerados por um script com semente fixa. Os resultados mostram o método, não o desempenho de uma empresa real. Com dados reais, o modelo precisaria ser treinado e testado de novo, e a nota deveria apoiar a decisão de crédito, não tomá-la sozinha.
