---
kind: project
title: Estruturação do HubSpot CRM
projectType: CRM & Automação
summary: Levantamento de requisitos, desenho de funis e scripts em Python para preparar a união de marketing e vendas da Flukka Pharma no mesmo CRM.
year: 2026
publishedAt: 2026-12-30
status: Etapa de estruturação entregue
featured: false
publish: true
cover: projects/hubspot-crm/cover.webp
locale: pt-BR
technologies: [HubSpot CRM, Python, APIs REST, Meta Ads, WhatsApp Business, Mapeamento de Processos]
problem: Os canais de aquisição e de atendimento funcionavam separados, e os cadastros não seguiam um padrão. Ficava difícil acompanhar o caminho do cliente entre marketing e vendas.
role: Responsável pela etapa de estruturação, com condução do levantamento de requisitos, desenho dos funis e dos canais, definição da governança das propriedades e desenvolvimento dos scripts em Python.
solution: Um desenho de funis integrados no HubSpot, com WhatsApp e Meta Ads previstos no fluxo comercial, propriedades catalogadas e validação dos dados com Python.
results:
  - Questionário de descoberta sobre o negócio, as áreas de marketing e vendas e as métricas de sucesso
  - Arquitetura de funis que conecta aquisição, atendimento e fluxo comercial
  - Scripts em Python para validar e catalogar as propriedades de contatos
  - Apoio à gestão das atualizações transacionais no CRM
architecture: [Levantamento de requisitos, Dicionário de propriedades, Funis e canais, Validação em Python]
embeds:
  - type: image
    title: Representação do funil, com Meta Ads e WhatsApp entrando no HubSpot e a passagem de marketing para vendas
    fallback: projects/hubspot-crm/cover.webp
    caption: Funil integrado. O desenho leva os canais ao mesmo CRM e padroniza a passagem de marketing para vendas. As etapas são ilustrativas.
  - type: image
    title: Exemplo fictício de dicionário de propriedades ao lado da conferência de três contatos
    fallback: projects/hubspot-crm/propriedades.webp
    caption: Dicionário e validação. Cada propriedade tem tipo e regra, e o que foge da regra volta para revisão. Exemplo fictício.
links: []
---

## O desafio antes da ferramenta

Implantar um CRM sem mapear o processo só leva o retrabalho para outra tela. Por isso, o projeto na **Flukka Pharma** começou por entender como leads, contatos e oportunidades circulavam entre marketing e vendas. Os requisitos e a estrutura de dados vieram antes das automações.

## Três frentes de trabalho

- **Descoberta e escopo.** O questionário alinhou o que cada área esperava com o que a ferramenta consegue fazer, antes da configuração.
- **Desenho da solução.** WhatsApp e Meta Ads entraram no mesmo desenho de funil, para rastrear a entrada dos leads e padronizar a passagem de marketing para vendas.
- **Automação e governança.** Os scripts em Python validam e catalogam as propriedades. O objetivo é reduzir erros manuais, evitar duplicidades e manter o modelo de dados documentado.

## O que essa base prepara

O dicionário de propriedades e o desenho dos funis servem de referência para a configuração, para as integrações por API e para futuras análises de conversão e retorno.

## Escopo deste case

Este case cobre a etapa que conduzi: descoberta de requisitos, desenho dos funis, dicionário de propriedades e automações em Python. A entrada em produção é uma etapa posterior e não faz parte dele, por isso não há números de conversão, vendas ou economia de tempo.

As imagens são representações feitas para o portfólio, não telas do HubSpot da empresa. Etapas, propriedades e contatos mostrados são exemplos.
