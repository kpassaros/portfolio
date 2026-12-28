// Catálogo do kit kits/cashflow-intelligence/datastudio-kit (dados 100% fictícios).
// scripts/check-catalog.mjs confere cada campo, vínculo e número com a base. Mantenha o objeto como JSON válido.
window.CATALOG = {
  "items": [
    {
      "id": "kpi-taxa-atraso", "kind": "KPI", "title": "Taxa de pagamentos em atraso",
      "text": "De tudo o que já foi pago, quanto foi pago depois do vencimento.",
      "formula": "movimentos \"Pago em atraso\" ÷ movimentos com data_pagamento",
      "note": "Títulos vencidos e ainda sem pagamento ficam fora da conta. Se entrassem, sobre todos os movimentos, a taxa passaria de 11,4% para 19,3%.",
      "value": 11.39, "unit": "%", "from": ["campo-status", "campo-data-pagamento"]
    },
    {
      "id": "kpi-saldo", "kind": "KPI", "title": "Saldo realizado",
      "text": "O que entrou menos o que saiu no período.",
      "formula": "Entradas realizadas − Saídas realizadas",
      "value": -541196.37, "unit": "R$", "from": ["kpi-entradas", "kpi-saidas"]
    },
    {
      "id": "kpi-entradas", "kind": "KPI", "title": "Entradas realizadas",
      "text": "Total efetivamente recebido.",
      "formula": "soma de valor_realizado onde tipo = \"Entrada\"",
      "value": 7323077.61, "unit": "R$", "from": ["campo-valor-realizado", "campo-tipo"]
    },
    {
      "id": "kpi-saidas", "kind": "KPI", "title": "Saídas realizadas",
      "text": "Total efetivamente pago.",
      "formula": "soma de valor_realizado onde tipo = \"Saída\"",
      "value": 7864273.98, "unit": "R$", "from": ["campo-valor-realizado", "campo-tipo"]
    },
    {
      "id": "kpi-vencido", "kind": "KPI", "title": "Valor vencido",
      "text": "Quanto passou do vencimento e continua sem pagamento, somando entradas e saídas.",
      "formula": "soma de valor_previsto onde status = \"Vencido\"",
      "note": "Usa o valor previsto porque o realizado é zero enquanto não há pagamento.",
      "value": 98220.44, "unit": "R$", "from": ["campo-valor-previsto", "campo-status"]
    },
    {
      "id": "kpi-aderencia", "kind": "KPI", "title": "Aderência ao previsto",
      "text": "Quanto do valor previsto se realizou.",
      "formula": "soma de valor_realizado ÷ soma de valor_previsto",
      "note": "É a razão entre as somas, não a média dos percentuais de cada linha. Inclui os vencidos, que têm previsto e ainda não têm realizado.",
      "value": 99.07, "unit": "%", "from": ["campo-valor-realizado", "campo-valor-previsto"]
    },
    {
      "id": "regra-duplicidade", "kind": "Regra", "title": "Remover movimentos duplicados",
      "text": "Quando o mesmo id_movimento aparece mais de uma vez, vale a primeira linha.",
      "value": 24, "unit": "linhas removidas", "from": ["tabela-bruta"]
    },
    {
      "id": "regra-texto", "kind": "Regra", "title": "Padronizar tipo e categoria",
      "text": "Remove espaços e iguala maiúsculas e minúsculas, para que \"SAÍDA\" e \" logística \" não virem grupos separados.",
      "value": 191, "unit": "linhas brutas fora do padrão", "from": ["tabela-bruta"]
    },
    {
      "id": "regra-datas", "kind": "Regra", "title": "Unificar o formato das datas",
      "text": "Vencimento e pagamento chegam como 17/04/2025 ou 2025-04-17. A base tratada guarda só o segundo formato.",
      "value": 166, "unit": "linhas brutas em dd/mm/aaaa", "from": ["tabela-bruta"]
    },
    {
      "id": "regra-moeda", "kind": "Regra", "title": "Converter valores em texto",
      "text": "Parte do valor previsto chega como \"R$ 5.329,09\" e precisa virar número antes de qualquer soma.",
      "value": 149, "unit": "linhas brutas com R$", "from": ["tabela-bruta"]
    },
    {
      "id": "regra-status", "kind": "Regra", "title": "Calcular o status do movimento",
      "text": "Pago até o vencimento: \"Pago no prazo\". Pago depois: \"Pago em atraso\". Sem pagamento e com o vencimento no passado: \"Vencido\".",
      "note": "Depende do dia em que o tratamento roda: um título sem pagamento vira \"Vencido\" com o passar do tempo.",
      "value": 143, "unit": "movimentos vencidos", "from": ["campo-data-vencimento", "campo-data-pagamento"]
    },
    {
      "id": "campo-id", "kind": "Campo", "title": "id_movimento", "type": "texto",
      "text": "Identificador único do lançamento. É a chave da tabela de movimentações.",
      "from": ["regra-duplicidade"]
    },
    {
      "id": "campo-data-competencia", "kind": "Campo", "title": "data_competencia", "type": "data",
      "text": "Mês de competência, gravado sempre como o primeiro dia do mês.",
      "from": ["tabela-bruta", "tabela-calendario"]
    },
    {
      "id": "campo-data-vencimento", "kind": "Campo", "title": "data_vencimento", "type": "data",
      "text": "Data em que o pagamento estava previsto.",
      "from": ["regra-datas", "tabela-calendario"]
    },
    {
      "id": "campo-data-pagamento", "kind": "Campo", "title": "data_pagamento", "type": "data",
      "text": "Data em que o pagamento aconteceu. Fica vazia enquanto não há pagamento.",
      "note": "Nove pagamentos caem fora da tabela de calendário, que vai de 01/01/2025 a 31/08/2026. Um relacionamento por esta data os deixaria sem mês.",
      "value": 9, "unit": "pagamentos fora do calendário", "from": ["regra-datas", "tabela-calendario"]
    },
    {
      "id": "campo-tipo", "kind": "Campo", "title": "tipo", "type": "texto",
      "text": "Natureza do lançamento: Entrada ou Saída.",
      "from": ["regra-texto"]
    },
    {
      "id": "campo-categoria", "kind": "Campo", "title": "categoria", "type": "texto",
      "text": "Classificação financeira, como Vendas, Folha ou Impostos.",
      "from": ["regra-texto", "tabela-categoria"]
    },
    {
      "id": "campo-centro-custo", "kind": "Campo", "title": "centro_custo", "type": "texto",
      "text": "Área responsável pelo lançamento.",
      "note": "O dicionário marca o campo como obrigatório, mas parte da base bruta chega sem ele.",
      "value": 53, "unit": "linhas brutas sem centro de custo", "from": ["tabela-bruta", "tabela-centro-custo"]
    },
    {
      "id": "campo-entidade", "kind": "Campo", "title": "entidade", "type": "texto",
      "text": "Cliente ou fornecedor, sempre com nome fictício.",
      "from": ["tabela-bruta", "tabela-entidade"]
    },
    {
      "id": "campo-forma-pagamento", "kind": "Campo", "title": "forma_pagamento", "type": "texto",
      "text": "Meio usado no pagamento: Boleto, Cartão, PIX ou Transferência.",
      "from": ["tabela-bruta", "tabela-forma-pagamento"]
    },
    {
      "id": "campo-status", "kind": "Campo", "title": "status", "type": "texto",
      "text": "Situação do pagamento, calculada a partir das datas.",
      "from": ["regra-status"]
    },
    {
      "id": "campo-valor-previsto", "kind": "Campo", "title": "valor_previsto", "type": "decimal",
      "text": "Valor esperado, em reais.",
      "from": ["regra-moeda"]
    },
    {
      "id": "campo-valor-realizado", "kind": "Campo", "title": "valor_realizado", "type": "decimal",
      "text": "Valor efetivamente pago ou recebido, em reais. É zero enquanto não há pagamento.",
      "from": ["tabela-bruta"]
    },
    {
      "id": "campo-origem", "kind": "Campo", "title": "origem", "type": "texto",
      "text": "De onde veio o registro. Nesta base, sempre \"Base sintética\".",
      "from": ["tabela-bruta"]
    },
    {
      "id": "campo-atualizado-em", "kind": "Campo", "title": "atualizado_em", "type": "data",
      "text": "Dia em que o registro passou pelo tratamento.",
      "from": ["tabela-bruta"]
    },
    {
      "id": "tabela-bruta", "kind": "Tabela", "title": "Base_Bruta", "file": "base_bruta.csv",
      "text": "Importação original, sem edição manual. Uma linha por lançamento recebido, com duplicidades e formatos misturados.",
      "value": 1624, "unit": "linhas", "from": []
    },
    {
      "id": "tabela-fato", "kind": "Tabela", "title": "Fato_Movimentacoes", "file": "base_tratada.csv",
      "text": "Base tratada que alimenta o painel. Uma linha por movimento financeiro, com id_movimento como chave.",
      "note": "Guarda o nome da categoria, do centro e da entidade, e não o código das dimensões. Renomear um item exige atualizar os dois lados.",
      "value": 1600, "unit": "linhas",
      "from": ["campo-id", "campo-data-competencia", "campo-data-vencimento", "campo-data-pagamento", "campo-tipo", "campo-categoria", "campo-centro-custo", "campo-entidade", "campo-forma-pagamento", "campo-status", "campo-valor-previsto", "campo-valor-realizado", "campo-origem", "campo-atualizado-em"]
    },
    {
      "id": "tabela-calendario", "kind": "Tabela", "title": "Dim_Calendario", "file": "dim_calendario.csv",
      "text": "Uma linha por dia, com ano, mês, trimestre e dia da semana.",
      "value": 608, "unit": "linhas", "from": []
    },
    {
      "id": "tabela-categoria", "kind": "Tabela", "title": "Dim_Categoria", "file": "dim_categoria.csv",
      "text": "Lista controlada de categorias financeiras.",
      "value": 11, "unit": "linhas", "from": []
    },
    {
      "id": "tabela-centro-custo", "kind": "Tabela", "title": "Dim_Centro_Custo", "file": "dim_centro_custo.csv",
      "text": "Lista controlada de áreas.",
      "value": 5, "unit": "linhas", "from": []
    },
    {
      "id": "tabela-entidade", "kind": "Tabela", "title": "Dim_Entidade", "file": "dim_entidade.csv",
      "text": "Clientes e fornecedores fictícios.",
      "value": 85, "unit": "linhas", "from": []
    },
    {
      "id": "tabela-forma-pagamento", "kind": "Tabela", "title": "Dim_Forma_Pagamento", "file": "dim_forma_pagamento.csv",
      "text": "Meios de pagamento aceitos.",
      "value": 4, "unit": "linhas", "from": []
    }
  ]
};
