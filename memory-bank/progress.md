# Progress

## Hito: Ingeniería impulsada por IA (rama `feature/agent-memory-bank`)
La infraestructura de agentes ya estaba en `main` (PR #2). En esta rama se revisa contra el enunciado y se mejora por etapas, un commit por etapa:
- [x] Etapa 1, banco de memoria: `techContext.md` documenta la configuración de agentes y la diferencia entre `.agents/` y `/agents` y `/skills`.
- [x] Etapa 2, `AGENTS.md`: flujo previo al commit con la skill que lo ejecuta, lista ampliada de archivos protegidos y cuándo detenerse a preguntar.
- [x] Etapa 3, reglas de `.agents/`: nueva regla `code-placement` (por patrón) con dónde va el código de `/uis`, `/services`, `/agents` y `/skills`.
- [x] Etapa 4, skills: nueva skill `commit-flow-check` (objetivo único, inputs y 9 criterios verificables). Sus comandos se probaron con casos que pasan y casos que fallan.

## Backend: propuesta de arquitectura (rama `docs/backend-architecture-proposal`)
- Documento `docs/ARCHITECTURE_PROPOSAL.md` (inglés, sin código): arquitectura en capas como monolito modular por dominio (`clinics`, `enquiries`, `auth`, `health`), un solo servicio FastAPI en `services/healthcore-api/` (aún no creado), routers bajo `/api/v1`, frontends separados (`uis/website`, `uis/backoffice`), CORS con orígenes explícitos y variables de entorno.
- Investigación citada en el documento: FastAPI (Bigger Applications, CORS, Settings), plantilla oficial `full-stack-fastapi-template` y MDN.
- Preguntas abiertas registradas en el documento: normativa de datos de salud, roles del personal, clínicas del Reino Unido, idiomas y base de datos inicial.
- El enunciado habla de cuatro hitos completados; el repo solo tiene el Hito 1 en `main`. No bloquea: el documento se basa en `BRIEFING.md`.

## Hecho
- Briefing agregado al repo.
- `AGENTS.md` y `.gitignore` (PR #1 mergeado).
- Landing `index.html` construida en la rama `feat/landing-page`: header, hero, servicios, why HealthCore, sedes, contacto y footer implementados.
- Verificación de la landing (2026-11-16):
  - Textos y datos contra `BRIEFING.md`: coinciden (hero, 3 servicios, 4 puntos de Why HealthCore, 6 sedes de EE. UU., contacto, footer, Schema.org con 6 `MedicalClinic`).
  - Navegador a 390, 768 y 1280 px: sin scroll horizontal, imágenes cargan, un solo `<h1>`. Consola sin errores salvo `favicon.ico` 404.
  - 29 enlaces/botones miden menos de 44 px a 390 px (no exigido por el briefing; sin revisar).
- Etapa 1 (Landing Page) cerrada en `feat/application-form` (2026-12-01), tablero en `plans/hito-1-sitio-publico.md`:
  - Favicon SVG (`assets/img/favicon.svg`): sin 404 en consola.
  - Selector EN | ES en el header: EN activo y ES deshabilitado ("coming soon"), por decisión del desarrollador.
  - Comando `npx http-server . -p 3000 -a 0.0.0.0` documentado en `README.md` ("Run locally").
  - Re-verificación a 390, 768 y 1280 px; teclado (Tab) y contraste AA (mínimo 4,76:1); `briefing-content-check` 7/7.
  - Lighthouse local (móvil): Performance 94, Accessibility 100, Best Practices 100, SEO 100.
- Etapa 2 (Formulario) cerrada en `feat/application-form` (2026-12-01), tablero `plans/hito-1-sitio-publico.md`:
  - `application.html`: 16 campos del briefing más `patient_id` condicional, 4 `fieldset`, selects con las opciones exactas, nota de partnerships y mensaje de éxito textuales, botones Enviar y Limpiar.
  - `validation.js`: reglas por campo y cruzadas (Paediatric, Evening vs horario de sede, seguro, `patient_id`, motivo con contador, consentimiento), tiempo real, `aria-invalid` + `aria-describedby` + `role="alert"`, resumen de errores y envío simulado.
  - Verificación: 17 mensajes de error idénticos al briefing, 390/768/1280 px, contraste AA, 17 pruebas unitarias de reglas, Lighthouse del formulario (móvil) 97 / 100 / 100 / 100.
  - Decisiones: nombres solo con letras (sin espacios ni guiones) por el briefing; avisos Evening según el día elegido; festivos no considerados; mensaje propio para `patient_id` (el briefing no define ninguno).
- Hallazgos de `/code-review` sobre el sitio (PR #4) corregidos en `fix/form-review-findings` (2026-12-02): con Enter desde un campo de texto ya no salen errores sobre el formulario vacío tras el éxito; los campos condicionales de seguro ya no aparecen en verde; el menú móvil se cierra al elegir un enlace, con Escape o al pulsar fuera (`assets/js/menu.js`); el selector de fecha de nacimiento ofrece exactamente lo que acepta la regla; comentario obsoleto eliminado. Pruebas unitarias en `tests/` (18 pasan). Lighthouse final (móvil): landing 95 / 100 / 100 / 100, formulario 92 / 100 / 100 / 100.
- Infraestructura de agentes: `memory-bank/`, `AGENTS.md`, `.agents/` (rama `chore/agent-infra`).
- Hallazgos de `/code-review` sobre el PR #3 corregidos en `fix/agent-infra-review` (2026-12-02): el flujo previo al commit cubre `validation.js`, `*.js`, `*.css` y `assets/`; los comandos de `commit-flow-check` salen de la tabla a bloques de código con `|` sin escapar (en macOS `\|` no coincidía con nada); criterios 4, 7 y 8 corregidos; los globs de las reglas listan archivos concretos en vez de `/*.html`. Los comandos se probaron con 55 casos (55 pasan).

## Siguiente
- Hito 1 entregado (2026-12-02): el sitio está en `main`, la URL pública de Codespaces y las capturas de Lighthouse están en la descripción del PR #4 y la URL del repo se envió en la plataforma (60/60). Siguiente hito: pendiente del enunciado.

## Decisiones
- 2026-10-22: la landing vive en la raíz como excepción documentada, porque el enunciado del Hito 1 lo exige (ver `techContext.md`). Todo frontend público nuevo va en `uis/website/`.
- 2026-10-22: el briefing pide EN+ES; por decisión del desarrollador esta tarea es solo en inglés y el español no se implementa.

## Pendiente
- Si el Codespace se apaga, la URL pública deja de responder: reiniciarlo mientras dure la evaluación.
- Sin lector de pantalla real: la estructura ARIA del formulario está verificada en el DOM, no por audio.
