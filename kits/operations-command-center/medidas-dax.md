# Medidas DAX
```DAX
Total Itens = COUNTROWS(Operacoes)
Horas = SUM(Operacoes[EsforcoHoras])
Backlog = CALCULATE([Total Itens], Operacoes[Status] = "Backlog")
Concluidos = CALCULATE([Total Itens], Operacoes[Status] = "Concluído")
Taxa Conclusao = DIVIDE([Concluidos], [Total Itens])
WIP = CALCULATE([Total Itens], Operacoes[Status] = "Em andamento")
Horas em Aberto = CALCULATE([Horas], Operacoes[Status] <> "Concluído")
Parte da Fila = DIVIDE([Horas em Aberto], CALCULATE([Horas em Aberto], ALL(Operacoes[Responsavel])))
```

Use `Responsavel` como eixo para comparar a fila de cada pessoa. Para conferir: 2.077 horas em aberto no total.
