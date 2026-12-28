# Governança de Metas Comerciais

Carga de metas por unidade, marca e competência com validação, versões e conciliação. O SQL é uma reconstrução para o portfólio, não o código original, e todos os dados são fictícios.

## Conteúdo

| Arquivo | O que faz |
| --- | --- |
| `sql/01_estrutura.sql` | Cria o banco, as tabelas e a regra de uma única versão vigente por chave |
| `sql/02_validar.sql` | Classifica cada linha recebida e registra o motivo da rejeição |
| `sql/03_comparar.sql` | Separa inclusão, atualização e registro mantido |
| `sql/04_gravar.sql` | Encerra a versão anterior e grava a nova em uma transação |
| `sql/05_conciliar.sql` | Confere se toda linha recebida teve destino |
| `sql/06_historico.sql` | Lista as revisões com valor anterior e variação |
| `sql/07_atingimento.sql` | Compara a venda com a meta original e com a vigente |
| `dados/` | Três cargas de metas com erros propositais, vendas e cadastros |
| `executar.mjs` | Roda tudo e atualiza a demonstração do site |

## Como executar

Requer Node, MySQL 8 e o cliente `mysql`. O script **apaga e recria** o banco `governanca_comercial_demo`.

```bash
node kits/governanca-comercial/executar.mjs --user=root --password
```

As opções são repassadas ao cliente `mysql`, que pode pedir a senha mais de uma vez. O resultado vai para `public/projects/governanca-comercial/demo/data.js`.

Para rodar uma carga à mão, preencha `carga` e `stg_meta`, defina `SET @carga_id = 1;` e execute os arquivos 02, 03 e 04 nessa ordem.

## Resultado esperado

| Carga | Recebidas | Incluídas | Atualizadas | Mantidas | Rejeitadas |
| --- | --- | --- | --- | --- | --- |
| 1 | 140 | 134 | 0 | 0 | 6 |
| 2 | 94 | 5 | 30 | 57 | 2 |
| 3 | 95 | 45 | 6 | 41 | 3 |
| 4, reenvio da 3 | 95 | 0 | 0 | 92 | 3 |
