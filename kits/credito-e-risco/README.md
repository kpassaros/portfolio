# Kit do case Crédito e Risco

`gerar_base.py` cria a base fictícia usada na demonstração: 240 clientes e seus títulos de janeiro de 2024 a novembro de 2026. A semente é fixa, então o resultado é sempre o mesmo.

```bash
pip install numpy
python kits/credito-e-risco/gerar_base.py public/projects/credito-e-risco/demo/dados.js
```

Cada título traz cliente, dia da emissão, prazo, valor e dias de atraso no pagamento (vazio quando está em aberto). Nenhum pagamento posterior à data da base aparece nela.

Os cálculos ficam em `public/projects/credito-e-risco/demo/modelo.js`, separados das telas, que ficam em `app.js`.

A pasta `bigquery/` mostra como a mesma base seria tratada em SQL na nuvem, do arquivo bruto ao resultado. É um exemplo: o aplicativo não depende dela.
