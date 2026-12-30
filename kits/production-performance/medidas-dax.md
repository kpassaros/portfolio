# Medidas DAX
```DAX
Produzido = SUM(Producao[ProduzidoKg])
Planejado = SUM(Producao[PlanejadoKg])
Perdas = SUM(Producao[PerdaKg])
Rendimento = DIVIDE([Produzido], [Planejado])
Lead Time Medio = AVERAGE(Producao[LeadTimeHoras])
Lotes Criticos = CALCULATE(DISTINCTCOUNT(Producao[Lote]), Producao[Risco] = "Alto")
Horas Planejadas = SUM(Producao[TempoPlanejadoHoras])
Horas Operando = [Horas Planejadas] - SUM(Producao[TempoParadaHoras])
Horas Teoricas = SUMX(Producao, DIVIDE(Producao[ProduzidoKg], Producao[CapacidadeKgHora]))
Horas Teoricas Boas = SUMX(Producao, DIVIDE(Producao[ProduzidoKg] - Producao[PerdaKg], Producao[CapacidadeKgHora]))
Disponibilidade = DIVIDE([Horas Operando], [Horas Planejadas])
Performance = DIVIDE([Horas Teoricas], [Horas Operando])
Qualidade = DIVIDE([Horas Teoricas Boas], [Horas Teoricas])
OEE = [Disponibilidade] * [Performance] * [Qualidade]
```

Para conferir, sem filtros: disponibilidade 85,58%, performance 87,10%, qualidade 97,87% e OEE 72,96%. `PerdaKg` faz parte de `ProduzidoKg`.
