# Higiene de contexto

- Antes de un `ls` o `git status` ciego, usa lo que ya sabes del directorio.
- Archivo desconocido o de más de 800 líneas: primero un esquema de símbolos (grep de `def|class|func|export|fn`) y después `read` con `offset`/`limit`. Nunca volcados completos.
- Dos o más lecturas, búsquedas o comandos independientes en el mismo turno: agrúpalos en una sola llamada (`execute` con `Promise.allSettled`, o `ctx_batch`).
- Comandos ruidosos: filtra el error o el resumen final; no pegues logs enteros.
- Exploración ruidosa: delégala a un subagente y pide un informe de 10 líneas como máximo.
- Comprobaciones dirigidas (≤45 s); no relances la suite completa por un cambio local.
- Prefijo estable: no recargues configuración ni cambies skills a mitad de sesión. Evita pausas largas (>60 s) entre llamadas al modelo.
