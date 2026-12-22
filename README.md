# opencode-session-snapshot

Plugin de [OpenCode](https://opencode.ai) que inyecta una **instantánea compacta (≤1.500 bytes)** del directorio de trabajo en el contexto de cada sesión: rama y estado de git, listado de primer nivel y manifiestos detectados (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `requirements.txt`).

La idea está portada de `SessionStart` de [INK-Q/agy-fast](https://github.com/INK-Q/agy-fast) (MIT): el agente deja de gastar sus primeros turnos explorando a ciegas y arranca sabiendo dónde está.

## Qué hace

En cada petición, el hook `context` del plugin añade al prompt del sistema:

```text
<session_snapshot>
# Snapshot (/ruta/de/trabajo)
git: main
## main...origin/main
 M src/index.ts
dirs/files:
./ ../
package.json
src/
manifests: package.json
</session_snapshot>
```

- **Una vez por directorio**: la instantánea se construye con comandos locales rápidos (timeout 800 ms) y se cachea en memoria. El texto es estable durante la sesión, así que no invalida la caché de prompt.
- **Con tope**: la función `cap()` recorta por líneas hasta 1.500 bytes, con elipsis si hace falta.
- **Sin duplicados**: si el prompt ya contiene `<session_snapshot>`, no se vuelve a inyectar.
- **A prueba de fallos**: si git no existe, no es un repositorio, o un comando falla, simplemente se omite esa línea.

## Qué NO hace

- No lee archivos grandes ni contenido del proyecto: solo git, un `ls` de primer nivel y la presencia de manifiestos.
- No poda historial de conversación ni salidas de herramientas.
- No sustituye a `context-mode` ni a `opencode-dcp`.

## Instalación

### npm

```bash
npm install -g @pablobp10/opencode-session-snapshot
```

Después añádelo a la lista `plugins` de `opencode.json`:

```json
{
  "plugins": ["@pablobp10/opencode-session-snapshot"]
}
```

### labins (Búnker)

```bash
labins --type npm @pablobp10/opencode-session-snapshot
```

o desde el registro canónico de `Lab/perfil/requirements.txt`:

```bash
labins --deps
```

## Configuración

No requiere configuración. Variable opcional:

| Variable | Efecto |
|---|---|
| `SNAPSHOT_DEBUG=1` | Escribe una línea por inyección en `$TMPDIR/session-snapshot.log` (cwd y bytes). Debe estar definida en el proceso del servidor de OpenCode, no solo en el cliente. |

## Termux / Android

Probado en Termux (Android, aarch64) con OpenCode v2.6.6. Usa solo módulos nativos de Node (`node:child_process`, `node:fs`, `node:os`, `node:path`); no necesita dependencias.

## AGENTS.md

El repo incluye un [AGENTS.md](AGENTS.md) con las reglas de higiene de contexto que acompañan a este plugin (lecturas no ciegas, esquema antes de archivos largos, agrupar llamadas independientes, filtrar salidas ruidosas, checks dirigidos e higiene de caché). Está pensado para que cualquier agente que trabaje en este repo o que use el plugin las aplique. El mismo archivo está instalado en `~/.config/opencode/AGENTS.md`.

## Desarrollo

```bash
# verificación manual en un directorio cualquiera
SNAPSHOT_DEBUG=1 opencode run "Say OK"
cat "$TMPDIR/session-snapshot.log"
```

## Licencia

MIT. Idea original: `SessionStart` de agy-fast (MIT).
