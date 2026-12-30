window.DEMO = {
  "title": "Production Performance Intelligence",
  "eyebrow": "Produção · rendimento · risco",
  "date": "Data",
  "columns": {
    "Data": "Data",
    "Lote": "Lote",
    "Produto": "Produto",
    "Linha": "Linha",
    "PlanejadoKg": "Planejado (kg)",
    "ProduzidoKg": "Produzido (kg)",
    "PerdaKg": "Perda (kg)",
    "RendimentoPct": "Rendimento (%)",
    "LeadTimeHoras": "Lead time (h)",
    "Risco": "Risco"
  },
  "filters": [
    "Linha",
    "Produto",
    "Risco"
  ],
  "kpis": [
    {
      "label": "Lotes",
      "hint": "no recorte",
      "agg": "count"
    },
    {
      "label": "Produzido",
      "hint": "toneladas",
      "agg": "sum",
      "field": "ProduzidoKg",
      "scale": 1000,
      "unit": " t",
      "digits": 1
    },
    {
      "label": "Rendimento",
      "hint": "produzido ÷ planejado",
      "agg": "ratio",
      "field": "ProduzidoKg",
      "over": "PlanejadoKg",
      "unit": "%",
      "digits": 1
    },
    {
      "label": "Perdas",
      "hint": "sobre o produzido",
      "agg": "ratio",
      "field": "PerdaKg",
      "over": "ProduzidoKg",
      "unit": "%",
      "digits": 2
    },
    {
      "label": "Lead time",
      "hint": "média por lote",
      "agg": "avg",
      "field": "LeadTimeHoras",
      "unit": " h",
      "digits": 1
    }
  ],
  "views": [
    {
      "id": "volume",
      "label": "Volume",
      "question": "Quanto cada linha e produto entrega?",
      "monthly": "Produção",
      "charts": [
        {
          "title": "Produção por linha",
          "by": "Linha",
          "metric": {
            "agg": "sum",
            "field": "ProduzidoKg",
            "scale": 1000,
            "unit": " t",
            "digits": 1
          }
        },
        {
          "title": "Produção por produto",
          "by": "Produto",
          "metric": {
            "agg": "sum",
            "field": "ProduzidoKg",
            "scale": 1000,
            "unit": " t",
            "digits": 1
          }
        }
      ]
    },
    {
      "id": "rendimento",
      "label": "Rendimento",
      "question": "Quem se aproxima do planejado?",
      "monthly": "Rendimento",
      "charts": [
        {
          "title": "Rendimento por linha",
          "by": "Linha",
          "metric": {
            "agg": "ratio",
            "field": "ProduzidoKg",
            "over": "PlanejadoKg",
            "unit": "%",
            "digits": 1
          }
        },
        {
          "title": "Rendimento por produto",
          "by": "Produto",
          "metric": {
            "agg": "ratio",
            "field": "ProduzidoKg",
            "over": "PlanejadoKg",
            "unit": "%",
            "digits": 1
          }
        }
      ]
    },
    {
      "id": "perdas",
      "label": "Perdas",
      "question": "Onde se perde mais em relação ao que se produz?",
      "monthly": "Perda",
      "charts": [
        {
          "title": "Perda por linha",
          "by": "Linha",
          "metric": {
            "agg": "ratio",
            "field": "PerdaKg",
            "over": "ProduzidoKg",
            "unit": "%",
            "digits": 2
          }
        },
        {
          "title": "Perda por produto",
          "by": "Produto",
          "metric": {
            "agg": "ratio",
            "field": "PerdaKg",
            "over": "ProduzidoKg",
            "unit": "%",
            "digits": 2
          }
        }
      ]
    },
    {
      "id": "lead",
      "label": "Lead time",
      "question": "Onde o lote demora mais?",
      "monthly": "Lead time",
      "charts": [
        {
          "title": "Lead time por linha",
          "by": "Linha",
          "metric": {
            "agg": "avg",
            "field": "LeadTimeHoras",
            "unit": " h",
            "digits": 1
          }
        },
        {
          "title": "Lead time por produto",
          "by": "Produto",
          "metric": {
            "agg": "avg",
            "field": "LeadTimeHoras",
            "unit": " h",
            "digits": 1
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
