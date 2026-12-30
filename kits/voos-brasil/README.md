# Voos do Brasil

Evolução do estudo [Atrasos Aéreos](../atrasos-aereos/): carga mensal dos voos publicados pela ANAC, regras de qualidade, previsão de atraso e um painel que roda dentro do Databricks.

**Estado da execução:** testado em Spark 4.3 local com o arquivo real de novembro de 2026 (85.171 linhas). Ainda não rodou no Databricks nem com os 12 meses, então os números da previsão ainda não valem como resultado.

## Fluxo

```text
CSV mensal da ANAC (Voo Regular Ativo)
  → bronze     texto como veio, com arquivo, data de publicação e horário da carga
  → lote       tipos, atraso em minutos, linhas cruzadas da fonte resolvidas
  → qualidade  regra bloqueante reprovada para aqui, sem tocar no que já foi publicado
  → prata      MERGE: entra voo novo, atualiza voo corrigido, retira voo que a ANAC tirou
  → ouro       fato, agregados do painel e atributos da previsão
  → previsão   quatro modelos comparados no MLflow, separados por data
```

O job roda todo dia 5. Ele relê o último mês carregado, porque a ANAC corrige o arquivo depois de publicar, e procura o seguinte.

## Onde olhar primeiro

| Arquivo | O que mostra |
| --- | --- |
| [`sql/publicar/`](sql/publicar/) | Carga incremental com `MERGE` e controle do que mudou |
| [`sql/prata/01_lote_voos.sql`](sql/prata/01_lote_voos.sql) | Limpeza dos problemas reais do arquivo da ANAC |
| [`sql/ouro/07_atributos_previsao.sql`](sql/ouro/07_atributos_previsao.sql) | Janelas que só usam o que se sabe 2 horas antes do voo |
| [`src/modelo.py`](src/modelo.py) | Treino, validação e teste em ordem de tempo, com MLflow |
| [`app/`](app/) | Painel no Databricks Apps, com leitura direta das tabelas |

## Rodar no Databricks

1. Crie uma pasta Git com este repositório no workspace.
2. Abra [`instalar_no_databricks.py`](instalar_no_databricks.py) e clique em **Run all**.

O notebook tenta baixar 12 meses da ANAC. Se o acesso for bloqueado, ele para e diz quais arquivos enviar ao volume `entrada`. Depois ele carrega, treina, cria o job mensal e publica o painel. Tudo fica no esquema `voos_brasil`.

Na Free Edition, o aplicativo é desligado depois de 24 horas e pode ser ligado de novo em **Compute > Apps**.

## Rodar localmente

Precisa de Python 3.11 ou mais novo e Java 17 ou 21. Coloque os CSVs em `.dados/entrada`, com o nome original.

```bash
pip install -r requirements.txt
python src/pipeline.py --local .dados
python src/modelo.py --local .dados
python src/exportar.py --local .dados --destino .dados/painel
python -m pytest tests
```

Ao mudar algo em `sql/`, rode `exportar.py` para atualizar o que o painel mostra em **Ver SQL**.

## Fontes

- Voos: ANAC, conjunto Voo Regular Ativo (VRA), em [dados abertos](https://sistemas.anac.gov.br/dadosabertos/). Os arquivos não ficam neste repositório.
- Aeroportos: pacote [airportsdata](https://pypi.org/project/airportsdata/).
- Contorno do mapa: Natural Earth, domínio público.

## Limites

- O recorte de análise é o voo doméstico regular com partida prevista.
- Os atrasos recentes usados na previsão existem no histórico. Para prever em tempo real, seria preciso uma fonte ao vivo, que a ANAC não oferece neste conjunto.
- O índice das companhias desconta aeroporto, mês e hora. Rota, frota e clima ficam de fora.
