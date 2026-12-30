---
kind: project
title: Atrasos Aéreos
projectType: Projeto de Dados & Engenharia
summary: Um pipeline em Databricks, com SQL e PySpark, sobre 336 mil voos reais, que mostra quando, com quem e em que condições os atrasos se acumulam.
year: 2026
publishedAt: 2026-12-30
status: Estudo de caso
featured: false
publish: true
cover: projects/atrasos-aereos/cover.webp
technologies: [Databricks, SQL, PySpark, Apache Spark, Unity Catalog, Delta Lake, Python, pytest, JavaScript]
problem: O percentual de atrasos de uma companhia mistura desempenho com contexto. Quem voa mais no fim da tarde, nos meses cheios ou em um aeroporto congestionado parece pior, mesmo quando opera melhor que as outras nas mesmas condições.
role: Escolha da base pública, modelagem em camadas, consultas SQL, regras de qualidade, testes, painel e análise.
solution: Um pipeline bronze, prata e ouro que preserva a origem, separa cancelamento de atraso e bloqueia a publicação se uma regra de qualidade falhar. Na camada ouro, cada companhia é comparada com as demais no mesmo aeroporto, mês e hora.
results:
  - 336.776 voos tratados, sem nenhuma perda entre a fonte e a camada final
  - Dez regras de qualidade, seis delas capazes de interromper o pipeline
  - Consultas SQL abertas ao lado de cada resposta do painel
  - Pipeline executado no Databricks, com seis tabelas idênticas às da rodada local
architecture: [CSV público, Bronze em Delta, Prata tipada, Regras de qualidade, Ouro com fato e dimensões, Painel]
demo: projects/atrasos-aereos/demo/index.html
embeds:
  - type: image
    title: Notebook no Databricks com as seis tabelas marcadas como igual, no catálogo workspace, com Spark 4.2.0 e 336.776 voos
    fallback: projects/atrasos-aereos/databricks-conferencia.webp
    caption: Conferência no Databricks em 30/12/2026. As seis tabelas saíram iguais às da execução em Spark local.
demoNote: Dados públicos e reais, de voos que saíram de Nova York em 2013. O painel lê só os totais já calculados pelo pipeline.
links:
  - label: Ver código e SQL
    url: https://github.com/kpassaros/portfolio/tree/main/kits/atrasos-aereos
    primary: true
---

## O que os dados mostram

**O dia começa bem e piora.** Das partidas programadas para as 5h, 6,3% saem com 15 minutos ou mais de atraso. Às 21h, são 37,8%.

**A mesma taxa pode esconder desempenhos diferentes.** United e Envoy atrasam 21,8% das partidas. Comparadas com as outras companhias no mesmo aeroporto, mês e hora, a United fica 15% abaixo do esperado e a Envoy, 3% acima.

**O atraso acompanha a aeronave.** Quando o voo anterior do mesmo avião no dia saiu atrasado, mais de 60% dos seguintes também atrasam. Quando saiu no horário, são de 18% a 28%, conforme a hora.

**O tempo ruim pesa, mas explica pouco do total.** A chuva quase dobra a taxa de atraso. Ainda assim, 79,5% dos atrasos aconteceram sem chuva, vento forte ou baixa visibilidade no aeroporto de origem.

## Decisões que mudam o resultado

- **Cancelado não é pontual.** Os 8.255 voos cancelados ficam fora da taxa de atraso e aparecem em um indicador próprio.
- **O clima é ligado pela hora em UTC.** A hora local se repete no fim do horário de verão e juntaria leituras erradas.
- **Lacuna vira aviso, não descarte.** Quatro destinos não estão no cadastro de aeroportos. Seus 7.602 voos continuam na base, marcados.
- **Erro de medição não vira extremo.** Uma leitura de vento de 1.048 milhas por hora foi anulada e registrada.

## Como foi verificado

Os testes montam bases mínimas e rodam os mesmos arquivos SQL do pipeline. As taxas por hora, companhia, aeronave e clima também foram recalculadas em pandas, fora do Spark, com o mesmo resultado.

Em 30/12/2026, o pipeline completo rodou no Databricks, em um workspace pessoal com Unity Catalog. O notebook compara as seis tabelas de resultado com as da execução em Spark local, e todas saíram iguais.

## Limites

No Databricks, a execução foi pelo notebook, sob demanda. O repositório também traz um job de quatro etapas para agendamento, que ainda não foi executado.

A base cobre só partidas de Nova York em 2013. As comparações mostram associação, não causa: rota, frota e tempo de solo não entram no índice das companhias.

Fonte: Bureau of Transportation Statistics, FAA, Iowa Environmental Mesonet e OpenFlights, reunidos no pacote nycflights13 (licença CC0).
