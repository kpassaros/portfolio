---
kind: project
title: Implantação HubSpot CRM
projectType: CRM & Automação
summary: Levantamento de requisitos, desenho de funis e scripts em Python para unir marketing e vendas da Flukka Pharma no mesmo CRM.
year: 2026
publishedAt: 2026-12-30
status: Projeto profissional
featured: false
publish: true
cover: projects/hubspot-crm/cover.webp
locale: pt-BR
technologies: [HubSpot CRM, Python, APIs REST, Meta Ads, WhatsApp Business, Mapeamento de Processos]
problem: Os canais de aquisição e de atendimento funcionavam separados, e os cadastros não seguiam um padrão. Ficava difícil acompanhar o caminho do cliente entre marketing e vendas.
role: Condução do levantamento de requisitos, desenho dos funis e dos canais, definição da governança das propriedades e desenvolvimento dos scripts em Python.
solution: Um desenho de funis integrados no HubSpot, com WhatsApp e Meta Ads ligados ao fluxo comercial, propriedades catalogadas e validação dos dados com Python.
results:
  - Questionário de descoberta sobre o negócio, as áreas de marketing e vendas e as métricas de sucesso
  - Arquitetura de funis que conecta aquisição, atendimento e fluxo comercial
  - Scripts em Python para validar e catalogar as propriedades de contatos
  - Apoio à gestão das atualizações transacionais no CRM
architecture: [Levantamento de requisitos, Dicionário de propriedades, Funis e canais, Validação em Python, Atualização do CRM]
embeds:
  - type: image
    title: Representação do funil, com Meta Ads e WhatsApp entrando no HubSpot e a passagem de marketing para vendas
    fallback: projects/hubspot-crm/cover.webp
    caption: Funil integrado. Os canais entram no mesmo CRM, e a passagem de marketing para vendas fica registrada. As etapas são ilustrativas.
  - type: image
    title: Exemplo fictício de dicionário de propriedades ao lado da conferência de três contatos
    fallback: projects/hubspot-crm/propriedades.webp
    caption: Dicionário e validação. Cada propriedade tem tipo e regra, e o que foge da regra volta para revisão. Exemplo fictício.
links: []
---

## O desafio antes da ferramenta

Implantar um CRM sem mapear o processo só leva o retrabalho para outra tela. Por isso, o projeto na **Flukka Pharma** começou por entender como leads, contatos e oportunidades circulavam entre marketing e vendas. A configuração e as automações vieram depois dos requisitos e da estrutura de dados.

## Três frentes de trabalho

- **Descoberta e escopo.** O questionário alinhou o que cada área esperava com o que a ferramenta consegue fazer, antes da configuração.
- **Desenho da solução.** WhatsApp e Meta Ads passaram a fazer parte do mesmo desenho de funil, para rastrear a entrada dos leads e padronizar a passagem de marketing para vendas.
- **Automação e governança.** Os scripts em Python validam e catalogam as propriedades. O objetivo é reduzir erros manuais, evitar duplicidades e manter o modelo de dados documentado.

## O que essa base permite

Com campos padronizados e funis conectados, a operação pode evoluir as integrações por API sem perder a integridade do CRM. A mesma base prepara futuras análises de conversão e retorno.

## Limites deste case

As imagens são representações feitas para o portfólio, não telas do HubSpot da empresa. Etapas, propriedades e contatos mostrados são exemplos. O case descreve o que foi entregue e não apresenta números de conversão, vendas ou economia de tempo.
