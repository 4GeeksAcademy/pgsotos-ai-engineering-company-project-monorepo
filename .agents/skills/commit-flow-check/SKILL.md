---
name: commit-flow-check
description: Ejecuta y reporta el flujo obligatorio previo al commit de AGENTS.md sobre los cambios en staging de este monorepo. Usar justo antes de cada commit. No modifica nada.
---

# commit-flow-check

## Objetivo único
Comprobar que los cambios en staging y el mensaje de commit cumplen el flujo previo al commit de `AGENTS.md`. Solo informa: no corrige, no hace commit ni push.

## Inputs
- `staging`: los cambios en staging (`git diff --cached`).
- `mensaje`: el texto del mensaje de commit que se va a usar, guardado en un archivo cuya ruta es `$MSG`.
- `confirmados` (opcional): archivos protegidos que el desarrollador autorizó tocar en esta tarea.

## Pasos
1. Ejecutar cada comando de la sección "Comandos", en orden, y aplicar la columna "PASA si" de la tabla.
2. Si el comando del criterio 5 imprime algo, ejecutar la skill `briefing-content-check`: sobre cada HTML en staging con su sección del briefing; si solo cambia `validation.js`, sobre `application.html` con la sección "Formulario".
3. Entregar la tabla de resultados y el veredicto.

## Criterios de aceptación
| # | Criterio | PASA si |
|---|---|---|
| 1 | La rama no es `main` | la salida no es `main` |
| 2 | No se tocan archivos protegidos sin confirmación | no hay coincidencias, o todas están en `confirmados` |
| 3 | `progress.md` está actualizado | el archivo aparece en staging |
| 4 | No hay frontends fuera de `uis/` | ninguno de los dos comandos imprime nada |
| 5 | El contenido, el HTML y `validation.js` coinciden con el briefing | el comando no imprime nada (NO APLICA), o todas las filas de `briefing-content-check` son PASA |
| 6 | No hay secretos | no hay coincidencias |
| 7 | El asunto es Conventional Commit | coincide |
| 8 | El cuerpo tiene Propósito, Objetivos y Resumen de cambios | no se imprime ningún `falta:` |
| 9 | No hay atribución de IA | no hay coincidencias |

## Comandos
Se copian tal cual: la barra `|` va sin escapar. Con `grep -E` de macOS (BSD), `\|` sería una barra literal y la comprobación nunca coincidiría. La lista de la excepción del criterio 4 debe coincidir con la de `memory-bank/techContext.md` ("Excepción vigente").

### 1
```bash
git branch --show-current
```

### 2
```bash
git diff --cached --name-only | grep -E '^(BRIEFING(\.es)?\.md|\.devcontainer/|\.gitignore|memory-bank/projectbrief\.md|company-choice\.md|CONTEXT(\.es)?\.md|AGENTS\.md|\.agents/)'
```

### 3
```bash
git diff --cached --name-only | grep -x 'memory-bank/progress.md'
```

### 4
Dos comandos. Miran archivos nuevos y modificados (`AM`). El primero, los de la raíz distintos de la excepción y de configuración (`*.config.js`); el segundo, HTML, CSS y componentes dentro de carpetas donde no pueden vivir.
```bash
git diff --cached --name-only --diff-filter=AM | grep -E '^[^/]+\.(html|css|js|jsx|tsx|vue|svelte)$' | grep -vE '^(index\.html|application\.html|validation\.js|[a-z.-]+\.config\.js)$'
git diff --cached --name-only --diff-filter=AM | grep -E '^[^/]+/.*\.(html|css|jsx|tsx|vue|svelte)$' | grep -vE '^(uis/|services/|docs/|packages/|assets/|\.agents/)'
```

### 5
Imprime los archivos que obligan a comprobar contra el briefing.
```bash
git diff --cached --name-only | grep -E '(\.html|^validation\.js)$'
```

### 6
```bash
git diff --cached | grep -nEi "^\+.*(api[_-]?key|secret|password|token)[a-z_]*[[:space:]]*[:=][[:space:]]*[\"']?[A-Za-z0-9_-]{12,}"
```

### 7
```bash
head -1 "$MSG" | grep -E '^(feat|fix|docs|chore|refactor|test|style|perf|ci|build|revert)(\([a-z0-9-]+\))?!?: .+'
```

### 8
```bash
for h in 'Propósito' 'Objetivos' 'Resumen de cambios'; do grep -q "^$h" "$MSG" || echo "falta: $h"; done
```

### 9
```bash
grep -iE 'co-authored-by|generated with' "$MSG"
```

## Salida esperada
Una tabla con una fila por criterio:

| # | Criterio | Resultado | Evidencia |
|---|---|---|---|
| 1 | ... | PASA / FALLA / NO APLICA | salida del comando o archivo concreto |

Veredicto final: `LISTO PARA COMMIT` si no hay ningún `FALLA`; si no, `NO LISTO` con el número de cada criterio que falló.

## Qué no hace
No edita archivos, no hace commit ni push y no decide si un archivo protegido se puede tocar: eso lo confirma el desarrollador.
