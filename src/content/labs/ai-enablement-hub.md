---
kind: lab
title: AI Enablement Hub
summary: Guia interativo para adoção responsável de IA, com classificação de risco, montagem de prompts e revisão humana.
year: 2026
status: Experimental
featured: false
publish: true
cover: labs/ai-enablement-hub/cover.webp
technologies:
  - Notion AI
  - Microsoft Copilot
  - Engenharia de prompt
  - HTML
  - CSS
  - JavaScript
maturity: Protótipo funcional navegável
hypothesis: Exercícios curtos, com regras explícitas, ajudam as pessoas a decidir quando usar IA e o que revisar antes de confiar na resposta?
experiments:
  - Classificar o conteúdo antes de enviá-lo a uma ferramenta de IA
  - Montar um pedido com objetivo, contexto, formato e limites
  - Conferir decisões e ações de uma reunião, apontando responsável e prazo ausentes
evidence:
  - Prévia executável incorporada ao portfólio
  - Regras legíveis no código, com o mesmo resultado para a mesma entrada
currentState:
  - Três exercícios independentes, editáveis pelo visitante
  - Exemplos, pessoas e classificações fictícios
unsupportedCapabilities:
  - Geração de texto por modelo de IA
  - Transcrição de áudio ou conexão com ferramentas de reunião
limitations:
  - As orientações são um ponto de partida e não substituem a política de segurança de cada empresa
  - O reconhecimento de decisões e ações depende das marcações “Decisão:” e “Ação:”
  - Nenhum ganho de produtividade ou adoção é declarado, porque não há medição que o sustente
nextTests:
  - Testar os exercícios com pessoas de áreas não técnicas
  - Ampliar os exemplos por tipo de tarefa
  - Medir se a revisão encontra mais lacunas com o guia do que sem ele
links: []
demo: labs/ai-enablement-hub/demo/index.html
locale: pt-BR
---

## O problema investigado

Usar IA sem contexto, cuidado com a informação ou validação humana gera respostas frágeis e risco de exposição. Um manual longo raramente é consultado no momento em que a dúvida aparece.

## Estrutura do experimento

O guia reduz a adoção a uma sequência: classificar, contextualizar, gerar, revisar e registrar. O Lab torna três dessas etapas praticáveis. Cada exercício aplica regras simples e visíveis, sem chamar nenhum modelo.

## O que observar

Marque “senha, token ou chave” e a orientação deixa de ser “use com cuidados”. No exercício de reunião, as ações sem responsável ou sem prazo voltam como itens a confirmar, em vez de serem completadas por suposição.

## Limite da evidência

O protótipo demonstra um método. Ele não mede aprendizado, não processa informação de empresa e não representa um assistente em produção.
