window.DEMO = {
  "title": "Central de Chamados & SLA",
  "eyebrow": "Volume · prazo · recorrência",
  "date": "DataAbertura",
  "columns": {
    "ChamadoID": "Chamado",
    "DataAbertura": "Abertura",
    "Categoria": "Categoria",
    "Prioridade": "Prioridade",
    "Status": "Status",
    "Unidade": "Unidade",
    "TempoResolucaoHoras": "Tempo (h)",
    "MetaSLAHoras": "Meta (h)",
    "DentroSLA": "No prazo",
    "Recorrente": "Recorrente"
  },
  "filters": [
    "Categoria",
    "Prioridade",
    "Status",
    "Unidade"
  ],
  "kpis": [
    {
      "label": "Chamados",
      "hint": "no recorte",
      "agg": "count"
    },
    {
      "label": "Dentro do SLA",
      "hint": "dos concluídos",
      "agg": "share",
      "where": {
        "Status": "Concluído"
      },
      "of": {
        "DentroSLA": "Sim"
      },
      "unit": "%",
      "digits": 1
    },
    {
      "label": "Em andamento",
      "hint": "chamados abertos",
      "agg": "count",
      "where": {
        "Status": "Em andamento"
      }
    },
    {
      "label": "Tempo médio",
      "hint": "dos concluídos",
      "agg": "avg",
      "field": "TempoResolucaoHoras",
      "where": {
        "Status": "Concluído"
      },
      "unit": " h",
      "digits": 1
    },
    {
      "label": "Recorrência",
      "hint": "dos chamados",
      "agg": "share",
      "of": {
        "Recorrente": "Sim"
      },
      "unit": "%",
      "digits": 1
    }
  ],
  "views": [
    {
      "id": "geral",
      "label": "Volume",
      "question": "Onde a demanda se concentra?",
      "monthly": "Chamados",
      "charts": [
        {
          "title": "Chamados por categoria",
          "by": "Categoria",
          "metric": {
            "agg": "count"
          }
        },
        {
          "title": "Chamados por prioridade",
          "by": "Prioridade",
          "metric": {
            "agg": "count"
          }
        }
      ]
    },
    {
      "id": "prazo",
      "label": "Prazo",
      "question": "Quais filas concluem dentro do SLA?",
      "where": {
        "Status": "Concluído"
      },
      "monthly": "Dentro do SLA",
      "charts": [
        {
          "title": "Dentro do SLA por categoria",
          "by": "Categoria",
          "metric": {
            "agg": "share",
            "of": {
              "DentroSLA": "Sim"
            },
            "unit": "%"
          }
        },
        {
          "title": "Dentro do SLA por prioridade",
          "by": "Prioridade",
          "metric": {
            "agg": "share",
            "of": {
              "DentroSLA": "Sim"
            },
            "unit": "%"
          }
        }
      ]
    },
    {
      "id": "recorrencia",
      "label": "Recorrência",
      "question": "O que volta a acontecer e merece correção na causa?",
      "where": {
        "Recorrente": "Sim"
      },
      "monthly": "Chamados recorrentes",
      "charts": [
        {
          "title": "Recorrentes por categoria",
          "by": "Categoria",
          "metric": {
            "agg": "count"
          }
        },
        {
          "title": "Recorrentes por unidade",
          "by": "Unidade",
          "metric": {
            "agg": "count"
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
