window.DEMO = {
  "title": "Operations Command Center",
  "eyebrow": "Capacidade · portfólio · risco",
  "date": "Data",
  "columns": {
    "ItemID": "Item",
    "Data": "Data",
    "Pilar": "Pilar",
    "Categoria": "Categoria",
    "Prioridade": "Prioridade",
    "Status": "Status",
    "EsforcoHoras": "Esforço (h)",
    "Risco": "Risco"
  },
  "filters": [
    "Pilar",
    "Categoria",
    "Prioridade",
    "Status",
    "Risco"
  ],
  "kpis": [
    {
      "label": "Itens",
      "hint": "no recorte",
      "agg": "count"
    },
    {
      "label": "Esforço",
      "hint": "horas estimadas",
      "agg": "sum",
      "field": "EsforcoHoras",
      "unit": " h"
    },
    {
      "label": "Em andamento",
      "hint": "itens em WIP",
      "agg": "count",
      "where": {
        "Status": "Em andamento"
      }
    },
    {
      "label": "Backlog",
      "hint": "itens na fila",
      "agg": "count",
      "where": {
        "Status": "Backlog"
      }
    },
    {
      "label": "Risco alto",
      "hint": "dos itens",
      "agg": "share",
      "of": {
        "Risco": "Alto"
      },
      "unit": "%",
      "digits": 1
    }
  ],
  "views": [
    {
      "id": "geral",
      "label": "Visão executiva",
      "question": "Para onde vai a capacidade do time?",
      "monthly": "Horas",
      "charts": [
        {
          "title": "Horas por pilar",
          "by": "Pilar",
          "metric": {
            "agg": "sum",
            "field": "EsforcoHoras",
            "unit": " h"
          }
        },
        {
          "title": "Horas por status",
          "by": "Status",
          "metric": {
            "agg": "sum",
            "field": "EsforcoHoras",
            "unit": " h"
          }
        }
      ]
    },
    {
      "id": "run",
      "label": "Run",
      "question": "Quanto da capacidade sustenta a operação atual?",
      "where": {
        "Pilar": "Run"
      },
      "monthly": "Horas",
      "charts": [
        {
          "title": "Horas por categoria",
          "by": "Categoria",
          "metric": {
            "agg": "sum",
            "field": "EsforcoHoras",
            "unit": " h"
          }
        },
        {
          "title": "Horas por risco",
          "by": "Risco",
          "metric": {
            "agg": "sum",
            "field": "EsforcoHoras",
            "unit": " h"
          }
        }
      ]
    },
    {
      "id": "improve",
      "label": "Improve",
      "question": "Onde estão as melhorias do que já existe?",
      "where": {
        "Pilar": "Improve"
      },
      "monthly": "Horas",
      "charts": [
        {
          "title": "Horas por categoria",
          "by": "Categoria",
          "metric": {
            "agg": "sum",
            "field": "EsforcoHoras",
            "unit": " h"
          }
        },
        {
          "title": "Horas por risco",
          "by": "Risco",
          "metric": {
            "agg": "sum",
            "field": "EsforcoHoras",
            "unit": " h"
          }
        }
      ]
    },
    {
      "id": "change",
      "label": "Change",
      "question": "Quanto sobra para mudar o negócio?",
      "where": {
        "Pilar": "Change"
      },
      "monthly": "Horas",
      "charts": [
        {
          "title": "Horas por categoria",
          "by": "Categoria",
          "metric": {
            "agg": "sum",
            "field": "EsforcoHoras",
            "unit": " h"
          }
        },
        {
          "title": "Horas por risco",
          "by": "Risco",
          "metric": {
            "agg": "sum",
            "field": "EsforcoHoras",
            "unit": " h"
          }
        }
      ]
    },
    {
      "id": "base",
      "label": "Base analítica",
      "question": "Os registros por trás dos números.",
      "table": true
    }
  ]
};
