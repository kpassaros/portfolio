# Atrasos Aéreos

Pipeline em camadas (bronze, prata e ouro) sobre 336.776 voos reais que saíram de Nova York em 2013. As regras estão em SQL; o PySpark carrega as fontes e coordena as etapas.

**Estado da execução:** os números em `resultados/` vêm de uma rodada em Spark 4.3 local com Delta Lake, em 28/12/2026. Em 30/12/2026, o notebook rodou no Databricks (Spark 4.2, Unity Catalog) e as seis tabelas saíram iguais. O job de `databricks.yml` ainda não foi executado.

## Onde olhar primeiro

| Arquivo | O que mostra |
| --- | --- |
| [`sql/ouro/05_companhia_comparavel.sql`](sql/ouro/05_companhia_comparavel.sql) | Comparação entre companhias descontando aeroporto, mês e hora |
| [`sql/ouro/03_fato_voos.sql`](sql/ouro/03_fato_voos.sql) | Tabela fato com janela sobre o voo anterior da mesma aeronave |
| [`sql/qualidade/01_regras.sql`](sql/qualidade/01_regras.sql) | Dez regras de qualidade, seis delas bloqueantes |
| [`tests/test_pipeline.py`](tests/test_pipeline.py) | Casos mínimos que rodam os mesmos arquivos SQL |

## Fluxo

```text
CSV do pacote nycflights13
  → bronze     texto como veio, com arquivo de origem e horário da carga
  → prata      tipos, situação do voo, horário em UTC, vento impossível descartado
  → qualidade  regra bloqueante reprovada interrompe aqui
  → ouro       fato, dimensões e respostas por hora, companhia, aeronave e clima
```

A base é fechada, então cada execução recria as tabelas. Com voos chegando todo dia, a prata passaria a usar `MERGE` por `id_voo`.

## Rodar localmente

Precisa de Python 3.10 ou mais novo e Java 17 ou 21. Na primeira vez, o Spark baixa o Delta Lake.

```bash
pip install -r requirements.txt
python src/pipeline.py --etapa tudo --local .dados
python src/exportar.py --local .dados
python -m pytest tests
```

Depois de mudar os resultados ou o SQL, rode `node scripts/atrasos-aereos-demo.mjs` na raiz do repositório para atualizar o painel do case.

## Rodar no Databricks

O caminho mais curto é o notebook [`executar_no_databricks.py`](executar_no_databricks.py): crie uma pasta Git com este repositório no workspace, abra o notebook e clique em **Run all**. A última parte compara as tabelas criadas com os arquivos de `resultados/`.

### Como job agendável

Precisa de um workspace com Unity Catalog e computação serverless, como o da Free Edition, e da [CLI do Databricks](https://docs.databricks.com/dev-tools/cli/).

```bash
databricks auth login
databricks bundle validate
databricks bundle deploy
databricks bundle run atrasos_aereos
```

O job cria o esquema `atrasos_aereos` no catálogo `workspace`. Para usar outro catálogo, acrescente `--var catalogo=NOME` aos três últimos comandos.

## Fonte

Dados do Bureau of Transportation Statistics (voos), da FAA (aeronaves), do Iowa Environmental Mesonet (clima) e do OpenFlights (aeroportos), reunidos no pacote [nycflights13](https://pypi.org/project/nycflights13/) 0.0.3, com licença CC0.

## Limites

- Só há partidas de Newark, Kennedy e LaGuardia. O trecho de volta de cada aeronave não aparece.
- Os resultados descrevem associação, não causa, e valem para 2013.
- O índice das companhias desconta aeroporto, mês e hora. Rota, frota e tempo de solo ficam de fora.
