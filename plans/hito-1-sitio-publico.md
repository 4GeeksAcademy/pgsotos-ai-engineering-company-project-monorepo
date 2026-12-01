# Hito 1 — Sitio web público de HealthCore

Fuente: enunciado del Hito 1 ("Lo que Necesitas Hacer", "Lo que Evaluaremos") y `BRIEFING.md`.
Última actualización: 2026-12-01.
Rama: `feat/application-form` (parte de `feat/landing-page`). Reglas del tablero: skill global `kanban-plan`.

## Stage 1 — Landing Page
Output: `index.html` verificada contra `BRIEFING.md`, con favicon, comando de arranque documentado y evidencia de rendimiento.
Commit: pending

### To do

### Doing

### Done
- [x] T1.13 Rendimiento ≥ 80 — `npx lighthouse http://localhost:3000/` (Lighthouse 13.6.0, móvil, throttling simulado): Performance 94, Accessibility 100, Best Practices 100, SEO 100; FCP 2,2 s, LCP 2,6 s, TBT 90 ms, CLS 0, Speed Index 2,5 s; única oportunidad: JS sin usar ~150 ms (Tailwind por CDN). Captura: `lighthouse-landing-mobile.png` y informe HTML en el scratchpad de la sesión
- [x] T1.14 Selector de idioma EN | ES en el header — `index.html`: grupo `role="group" aria-label="Language"` con EN activo (`aria-current`) y ES `button disabled` con `aria-label="Spanish, coming soon"` y `title`; Playwright sobre `http://localhost:3000/` a 390/768/1280 px: visible en los 3, sin scroll horizontal, contraste EN 7,54:1 y ES 4,76:1 (AA), el botón deshabilitado no entra en el orden de Tab (Skip, HealthCore, Home, Services, Locations, Contact, Request…), consola 0 errores y 0 warnings
- [x] T1.12 `briefing-content-check` sobre `index.html`: 7 de 7 criterios PASA (Playwright sobre `http://localhost:3000/`) — 6 sedes: 18/18 textos (nombre, teléfono, horario) y cada sede agrupada en su fila/tarjeta; 4 datos de contacto exactos; JSON-LD: 1 `MedicalOrganization` con sus 10 claves + 6 `MedicalClinic` con `name`/`telephone`/`openingHours`/`parentOrganization`; 1 `h1` ("Healthcare that fits your life"); 0 anclas rotas; 0 `img` sin `alt`; consola 0 errores y 0 warnings en 390/768/1280. Extra: subtítulo y CTA del hero, 9/9 textos de Services, 8/8 de Why HealthCore, footer, nav Home/Services/Locations/Contact y orden de secciones coinciden; sin sedes UK
- [x] T1.11 Teclado y contraste verificados (Playwright, `http://localhost:3000/`) — Tab real a 1280 px: 31/31 elementos alcanzables, orden lógico (empieza en "Skip to main content"), todos con indicador de foco visible y dentro del viewport; a 390 px: 28/32 por Tab y los otros 4 son los enlaces del menú móvil plegado, que se abren con Enter sobre `summary` y reciben foco (`#home Home`); contraste WCAG AA calculado en 97 elementos de texto: mínimo 4,76:1, 0 fallos, 0 textos sobre imagen
- [x] T1.10 Landing re-verificada a 390, 768 y 1280 px (Playwright sobre `http://localhost:3000/`) — en los 3 anchos: `scrollWidth` = `clientWidth` (sin scroll horizontal), 0 elementos fuera del viewport, 1 `h1`, imagen del hero cargada, consola 0 errores y 0 warnings
- [x] T1.9 Comando `npx http-server . -p 3000 -a 0.0.0.0` documentado en `README.md` (sección "Run locally") — ejecutado tal cual: `http://localhost:3000/` responde 200
- [x] T1.8 Favicon SVG (`assets/img/favicon.svg`, enlazado en `index.html`) — en Chrome: `GET /assets/img/favicon.svg` 200, sin petición a `favicon.ico`, consola sin mensajes
- [x] T1.1 `index.html` con HTML5 semántico — `header=1 nav=3 main=1 section=5 footer=1` (conteo con node sobre `index.html`)
- [x] T1.2 Header con nombre y navegación, hero con CTA y secciones Services, Why HealthCore, Locations, Contact — commits `78e704c`, `eb904c4`
- [x] T1.3 Footer con contacto, navegación y redes — commit `afa1826`
- [x] T1.4 Los 3 botones "Request an appointment" apuntan al formulario — `href="application.html"` ×3
- [x] T1.5 Tailwind mobile-first con breakpoints — CDN `@tailwindcss/browser@4`; `sm:` ×18, `md:` ×9, `lg:` ×5; sin `styles.css`
- [x] T1.6 `alt` descriptivo en imágenes y un solo `h1` — 1 `img`, 0 sin `alt`; `h1` = 1; 0 anclas internas rotas
- [x] T1.7 Schema.org en JSON-LD — `JSON.parse` correcto; 1 `MedicalOrganization` + 6 `MedicalClinic`

## Stage 2 — Formulario
Output: `application.html` y `validation.js` con los 16 campos del briefing, validaciones y mensajes textuales, y envío simulado.
Commit: pending

### To do
- [ ] T2.1 Crear `application.html` con estructura semántica, header/footer coherentes con la landing y `<form novalidate>` — la página carga sin 404 desde los botones de la landing
- [ ] T2.2 Campos con `name` exacto del briefing, `label for`, tipos de input y `required` — los 16 `name` presentes (más `patient_id` condicional)
- [ ] T2.3 Agrupar con `fieldset`/`legend` (datos personales, cita, seguro, motivo y consentimiento) — cada campo vive dentro de un grupo
- [ ] T2.4 Selects con opciones exactas — 6 sedes de la tabla Locations, 7 servicios, 2 idiomas, 3 franjas horarias
- [ ] T2.5 Radios `new_patient` y `has_insurance` con campos condicionales — `insurance_provider` e `insurance_member_id` aparecen con "Yes"; `patient_id` aparece con `new_patient` = No
- [ ] T2.6 Estilos Tailwind responsive con estados de foco, error y éxito, nota de partnerships textual y botones Enviar y Limpiar — se ve bien a 390, 768 y 1280 px
- [ ] T2.7 `validation.js`: nombre, apellido (letras con acentos, 2–50), fecha de nacimiento (0–120 años), email y teléfono con código de país — mensajes textuales del briefing
- [ ] T2.8 `validation.js`: `preferred_date` (≥ 1 día hábil, ≤ 60 días) y campos obligatorios de selects y radios — mensajes textuales
- [ ] T2.9 `validation.js`: reglas cruzadas — Paediatric Care exige < 18 años, aviso de franja Evening con sedes que cierran antes (San Antonio 6pm, Austin North 7pm, Orlando 6pm), seguro condicional, `patient_id` con formato `HC-` + 6 alfanuméricos
- [ ] T2.10 `validation.js`: `health_concern` 20–500 con contador en vivo y `contact_consent` obligatorio
- [ ] T2.11 Validación en tiempo real (input/blur), `aria-invalid`, `aria-describedby` y errores anunciados con `role="alert"`; el envío se bloquea con errores
- [ ] T2.12 Mensaje de éxito textual al validar, y botón Limpiar que restablece campos, errores y contador
- [ ] T2.13 Ejecutar la skill `briefing-content-check` sobre `application.html` — todos los criterios en PASA
- [ ] T2.14 Verificar a 390, 768 y 1280 px y probar cada validación — 0 errores en consola; Lighthouse ≥ 80
- [ ] T2.15 Entrega: subir la rama, exponer el puerto 3000 como Public en Codespaces y medir con PageSpeed — URL pública y captura de Lighthouse/PageSpeed ≥ 80 en la descripción del PR (acción del desarrollador; el PR se abre contra `main`, sin push directo)

### Doing

### Done
