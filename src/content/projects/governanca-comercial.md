---
kind: project
title: Governança de Metas Comerciais
projectType: Projeto de Dados & Engenharia
summary: Carga de metas por unidade e marca com validação, versões e conciliação em SQL, para saber se o resultado mudou pela venda ou pela meta.
year: 2026
publishedAt: 2026-12-28
status: Estudo de caso
featured: false
publish: true
cover: projects/governanca-comercial/cover.webp
technologies: [SQL, MySQL, QlikView, QVD, Google Sheets, Google Apps Script]
problem: Metas comerciais mantidas em planilhas separadas e sem validação chegavam com erros e eram substituídas sem registro, o que reduzia a confiança no acompanhamento.
role: Construção do fluxo de captura, da chave composta, das validações, da comparação entre versões e da gravação do histórico.
solution: No projeto original, planilha, QlikView com QVD e MySQL classificavam cada registro como inclusão, atualização ou mantido. Aqui, a mesma lógica foi reconstruída em SQL, sobre dados fictícios.
results:
  - "No projeto original: 15.555 registros processados em uma carga documentada, com 61 unidades e 255 marcas"
  - "Na reconstrução: cada linha recebida termina como incluída, atualizada, mantida ou rejeitada com motivo"
  - "Na reconstrução: o reenvio do mesmo arquivo não grava nenhuma versão nova"
  - "Na reconstrução: atingimento calculado contra a meta original e contra a vigente, lado a lado"
architecture: [Planilha de metas, Cópia fiel do arquivo, Validação, Comparação com a vigente, Histórico de versões, Conciliação, Atingimento]
demo: projects/governanca-comercial/demo/index.html
links:
  - label: Ver o SQL no GitHub
    url: https://github.com/kpassaros/portfolio/tree/main/kits/governanca-comercial
    primary: true
---

## A pergunta por trás do histórico

Quando uma meta é substituída sem registro, o atingimento muda e ninguém sabe dizer o motivo. Na base fictícia, a Unidade Centro fecha março com 84,7% da meta original e 94,1% da meta vigente. A venda é a mesma nos dois casos. Só dá para explicar a diferença porque a versão anterior continua guardada.

## Comparar antes de gravar

A chave de uma meta é a combinação de unidade, marca e competência. Cada linha válida é comparada com a versão vigente da mesma chave, e o resultado decide o que acontece com ela.

```sql
UPDATE carga_item i
LEFT JOIN meta_historico h
  ON  h.unidade_id  = i.unidade_id
  AND h.marca_id    = i.marca_id
  AND h.competencia = i.competencia
  AND h.vigente     = 1
SET i.situacao = CASE
  WHEN h.versao IS NULL            THEN 'INCLUIDO'
  WHEN h.valor_meta = i.valor_meta THEN 'MANTIDO'
  ELSE 'ATUALIZADO'
END
WHERE i.carga_id = @carga_id
  AND i.situacao = 'VALIDO';
```

## Uma única meta vigente por chave

A regra não depende só do script. A coluna `vigente` vale 1 na versão aberta e nulo nas encerradas. Como o MySQL aceita vários nulos em um índice único, o histórico cresce à vontade, mas uma segunda versão aberta é recusada.

```sql
  vigente     TINYINT GENERATED ALWAYS AS (IF(valida_ate IS NULL, 1, NULL)) STORED,
  PRIMARY KEY (unidade_id, marca_id, competencia, versao),
  -- O banco recusa duas versões vigentes para a mesma chave.
  UNIQUE KEY uk_uma_vigente (unidade_id, marca_id, competencia, vigente),
```

## Decisões que evitam erro silencioso

- **Chave repetida no arquivo rejeita todas as ocorrências.** Escolher uma delas seria adivinhar qual meta está certa.
- **Valor fora do formato não é corrigido.** Um texto como `18.400` pode ser dezoito mil ou dezoito, então volta para quem enviou.
- **Meta ausente no arquivo continua valendo.** Um envio parcial não apaga o que já estava aprovado.
- **Venda sem meta aparece em coluna própria.** Ela não entra no percentual nem some do total.

## Limites

O SQL desta página é uma reconstrução feita para o portfólio, não o código original. Ele foi executado em MySQL 8 sobre unidades, marcas, metas e vendas fictícias. A parte de QlikView, QVD e planilha pertence ao projeto original e não faz parte da demonstração. A empresa não é identificada, e os percentuais da base fictícia não representam o desempenho dela.
