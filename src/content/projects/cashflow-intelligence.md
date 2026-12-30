---
kind: project
title: CashFlow Intelligence
projectType: Projeto de Dados & BI
summary: Solução de inteligência financeira que consolida seis fontes, automatiza tratamento e conciliação e entrega análises no DataStudio.
year: 2026
publishedAt: 2026-09-13
status: Concluído
featured: true
publish: true
cover: projects/cashflow-intelligence/cover.webp
technologies: [DataStudio, Google Sheets, Google Apps Script, SQL, HTML]
problem: Informações financeiras distribuídas em fontes com estruturas, nomenclaturas e granularidades diferentes dificultavam a consolidação confiável.
role: Arquitetura do processo, desenvolvimento do pipeline, regras de qualidade, conciliação, modelo analítico e componentes visuais.
solution: Tratamento automatizado das fontes brutas, geração de fatos e dimensões e atualização do dashboard financeiro.
results:
  - Pipeline reproduzível com preservação das fontes brutas
  - Modelo analítico com conciliação e log de qualidade
  - Dashboard navegável com atualização programada
  - Representação interativa em HTML com seis visões, do saldo mensal à qualidade da base
demo: projects/cashflow-intelligence/demo/index.html
architecture: [CSV e fontes brutas, Google Sheets, Apps Script, Fatos e dimensões, DataStudio]
embeds:
  - type: iframe
    title: CashFlow Intelligence — Dashboard Financeiro
    url: https://datastudio.google.com/embed/reporting/40e39169-0660-4056-8589-6b20f063e2cd/page/p_5n6cpchl7d
    aspectRatio: 16/9
    sandbox: [allow-storage-access-by-user-activation, allow-scripts, allow-same-origin, allow-popups, allow-popups-to-escape-sandbox]
links:
  - label: Abrir dashboard
    url: https://datastudio.google.com/u/0/reporting/40e39169-0660-4056-8589-6b20f063e2cd/page/p_5n6cpchl7d
    primary: true
  - label: Abrir planilha de dados
    url: https://docs.google.com/spreadsheets/d/e/2PACX-1vTEdrgpOGIfwpSgu1s4PSwMTPSJjrtkEUDTbwEKFHbCkkm37o1KTN9FGMcxIJ9HyTG3hd6lakeDJCti/pubhtml
    primary: false
---

## Duas formas de explorar

A primeira demonstração é uma representação em HTML, feita com a mesma base tratada que está no kit. Ela responde às perguntas do projeto em seis visões, com filtros, dica em cada marca e uma tabela por gráfico. Logo abaixo está o painel original, no DataStudio.

## O que a base mostra

As saídas superaram as entradas em 12 dos 20 meses. O saldo acumulado chegou ao ponto mais baixo em novembro de 2025 e se recuperou só em parte até agosto de 2026.

## Limites

Todos os registros são fictícios. A representação lê uma cópia fixa da base; a atualização programada acontece no fluxo do DataStudio.
