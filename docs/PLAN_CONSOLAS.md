# Plan: Consolas del CSA y del Director en la plataforma

**Estado:** aprobado con las decisiones del 25 y 26 nov 2026 (§0). Fases 0 y 1 aprobadas
y probadas. Ajustes de la fase 1, fase 2 (compromisos) y panel "Propuestas de Claude"
(2 dic) construidos en la rama `consolas`, sin push, en revisión. · **Rama:** `consolas`

**Qué es esto:** el plan para construir las consolas del CSA y del Director como un
módulo nuevo de esta app Angular. Las consolas leen y escriben los cajones que ya están
en producción en `Database` (ref `xujscamqorwckpqamnie`), y solo lo hacen con la sesión
del usuario. Los mockups de `referencia/consolas/` son el spec de UI. Revo OS
(`referencia/revo-os/`) es solo referencia: de ahí salen el catálogo de consolas por rol,
la marca y la idea de la pantalla de usuarios.

## Resumen

- **Módulo:** `consolas` se carga de forma perezosa bajo `/dashboard/consolas`, con
  componentes standalone, que es el patrón de este repo (no hay NgModules).
- **Sesión:** las consolas exigen entrar con Google. Quien entró con correo y contraseña
  ve "sin acceso" con la indicación de entrar con Google. `login.component.ts` no se toca.
- **Acceso a datos:** toda lectura y escritura usa el cliente de Supabase que ya existe
  (`SupabaseService`, con la sesión del usuario). RLS y los triggers son la autorización;
  los guards solo deciden qué pantalla mostrar.
- **Rol:** sale de la fila propia en `consola_usuarios`. Quien no tiene fila activa ve
  "sin acceso".
- **Orden de entrega:** Rutina del CSA → Compromisos → Captura del semáforo, Portafolio y
  Expediente → Plantillas y Estadísticas → Director (Portafolio hoy, Escalamientos,
  Actividades) → Usuarios (solo lectura).
- **Fuera de v1:** todo lo que depende del estándar del director, que no está firmado: su
  rutina, la sesión con el CSA, gates y auditoría.
- **Errores:** se traducen en un solo lugar, primero por `hint` (`sellado`, `candado`,
  `escalamiento`) y luego por SQLSTATE y constraint, y se muestran junto a la acción que
  falló.
- **Pruebas:** en producción, solo con el CSA de prueba (`csa_nombre = 'PRUEBA'`).
- **Lo que no hace la app:** no genera la rutina, no detecta escalamientos, no borra filas
  y no toca leads.

---

## 0. Decisiones del 25 nov 2026

| # | Decisión | Efecto en el plan |
|---|---|---|
| 1 | Las consolas exigen entrar con Google. No se toca `login.component.ts`. | Sin sesión de Supabase → "sin acceso" con la indicación de entrar con Google (§3.3). |
| 2 | `/dashboard/consolas` entra a la condición de Sales Tools en `GuardianGuard`. | Hecho en la fase 0. |
| 3 | El estándar del director **no** está firmado. Escalamientos sí funciona hoy. | Fuera de v1: Mi rutina del director, Sesión con el CSA, Gates y Auditoría. |
| 4 | Correcciones al contrato de errores (hint `escalamiento`, candado en dos partes, semana actual por RPC, sellado solo en `rutina_instancias`, `una_por_semana` nueva). | §2 y §3.5–3.6. |
| 6 | El generador del lunes existe: `public.consolas_generar_semana()`, pg_cron, lunes 12:00 UTC. Los usuarios no lo pueden llamar. `semaforo_semanal` se captura a mano. | Pantalla nueva de captura del semáforo (§4, pantalla 3). |
| 8 | No hay columna para el motivo de cancelación. | Cancelar queda fuera de la fase 2 hasta que exista la columna. |
| 9 | Evidencia: solo URL en la fase 1. Sin políticas de Storage. | §3.7. |
| 10 | Las altas las hace Axel. | La pantalla de usuarios es de solo lectura. |
| 11 | No se sabe quién más escribe `rutina_instancias`, pero el sellado ya bloquea editar semanas pasadas. | Nota en §1.4; no bloquea. |
| 12 | Lista madre cerrada: `cliente_nombre = Desarrolladores."Desarrollador"`, `proyecto_nombre = Proyectos."Nombre"`, y toda fila trae `proyecto_id`. | Cliente y proyecto siempre se eligen de la lista madre. |
| 15 | Todo lo que quedó fuera de v1 se queda fuera. | §3.2. |
| 16 | Se prueba en producción con un CSA dedicado (`csa_nombre = 'PRUEBA'`). Nunca se crean ni modifican filas de CSAs reales al probar. Las actividades de prueba empiezan con "[PRUEBA]". Hay un aviso visible "PRUEBA". | Aviso en el shell (hecho en la fase 0); prefijo en la fase 2; §6. |
| 17 | `referencia/` va a `.gitignore`. | Hecho en la fase 0. |
| — | Los tipos de la base salen de `supabase gen types`, no de modelos escritos a mano. | §3.4. Archivo generado en `nucleo/supabase.types.ts` desde el 26 nov. |

**26 nov 2026:**

| Decisión | Efecto en el plan |
|---|---|
| Fase 0 aprobada y probada con login real (rol, semana y aviso PRUEBA). | — |
| El CSA de prueba es la cuenta de Axel (axel@revore.mx), por ahora con `rol = 'csa'` y `csa_nombre = 'PRUEBA'`. El generador le da solo sus 3 filas de cartera por semana (`apertura-semanal`, `rutina-diaria`, `sesion-director`), sin cliente ni proyecto. | Las pruebas de la fase 1 usan esas 3 filas (§6). |
| Las filas permanentes de `PRUEBA` se aceptan; Axel las limpia en la base. | — |
| Las vistas y estadísticas del director excluyen `csa_nombre = 'PRUEBA'` por omisión. | Selector de CSA del director sin `PRUEBA`, salvo la casilla "Incluir el CSA de prueba" (§3.3). |
| Rutina diaria: las casillas siguen editables, con la instancia pendiente o hecha, hasta que se selle la semana. **Corrección:** la base no la cierra sola; se cierra como cualquier instancia, y al sellarse queda como esté (pendiente cuenta como no hecha). | Las casillas se pueden marcar y desmarcar con la instancia pendiente o hecha; solo una saltada o una semana sellada las fija (§4, pantalla 1). |
| Fase 1 probada con `PRUEBA` (candado `P0001`, sin hallazgos, saltar, casillas, semanas). | — |
| 12: "Reabrir" solo en la semana en curso, solo para el CSA dueño, con diálogo de confirmación. La base permite hecha → pendiente en la semana en curso y limpia `hecha_en`. | Botón "Reabrir" en instancias hechas (§4, pantalla 1). |
| 13: las actividades derivadas de cartera sin proyecto están bien. Selector **opcional** de proyecto en el formulario, solo con los proyectos del CSA en sus filas de rutina de la semana en curso (nunca de `PRUEBA`), por omisión "Ninguno". Nunca texto libre. | Formulario compartido de actividad (§4). |
| 14: el trigger pide actividad derivada o «sin hallazgos» con justificación en toda instancia que se marca hecha, incluida la rutina diaria. | Sin cambio: la pantalla ya lo asumía. |

**2 dic 2026 (después de probar Compromisos):**

| Decisión | Efecto en el plan |
|---|---|
| Tarjetas: Abiertos · Vencidos · Cumplidos. Se quita "Esperan conversación". Respetan Rol, Persona y Proyecto, no Estado; un clic es un atajo de estado. | Pantalla 2. Pregunta 18 resuelta. |
| Filtros: cuatro listas (Estado multiselección, Rol, Persona, Proyecto) más "Solo vencidos", combinadas con Y y en la URL. Se van "Verificables", "Cualitativos" y "De checklist" (si vuelven, como lista Origen). | Pantalla 2. Pregunta 17 resuelta. |
| Rutina: las saltadas también se reabren (semana en curso, CSA dueño, con confirmación); se limpia `motivo_salto` y el motivo se precarga. | Pantalla 1. Pregunta 15 resuelta. |
| Propuestas: si `responsable_nombre` coincide con una persona registrada, se preselecciona. | Pantalla 2b. |
| Compromisos: cliente · proyecto en cada fila, y "Cliente / proyecto" editable (de la cartera; las tres columnas juntas). | Pantalla 2. |
| A la rutina de `PRUEBA` se agregó un proyecto de prueba (Grupo San Carlos — INFORMACION GENERAL). | Cada CSA ve los clientes y proyectos de su propia rutina, PRUEBA incluido (antes PRUEBA no veía ninguno). Nunca se mezclan filas de PRUEBA con las de un CSA real. Pregunta 16 resuelta. |

**3 dic 2026 (Estadísticas):**

| Decisión | Efecto en el plan |
|---|---|
| Pestaña "Estadísticas" del director, de una sola fuente: `consolas_estadisticas(p_semana)` (migración `20261203000000_consolas_estadisticas`, solo directores). | Pantalla 7, ruta `director/estadisticas`. |
| La base pone `actividades.cumplida_en` y `actualizado_en`; la app no los manda nunca. | Ya era así: la app solo lee `actualizado_en` para ordenar. |
| Umbrales provisionales (pendientes de firma de Pancho): % verde ≥ 80, ámbar 65–79, rojo < 65; vencidos sin gestión verde 0, ámbar 1–2, rojo ≥ 3. | Una constante: `UMBRALES_ESTADISTICAS`. |
| Semáforo con los colores de la app (`$aux-color`: success, warning, error). | Tokens `--c-verde`, `--c-ambar`, `--c-rojo` en `_consolas.scss`. Pregunta 10: resuelta para Estadísticas. |
| La fila de PRUEBA se ve en Estadísticas (al final, apagada, "PRUEBA · cuenta de prueba") y nunca cuenta en las tarjetas. | Excepción a "el director no ve PRUEBA por omisión" para esta pestaña. |

**3 dic 2026 (Configuración de la rutina):**

| Decisión | Efecto en el plan |
|---|---|
| El director ajusta por CSA qué reuniones genera el sistema: agrupar proyectos de un cliente en una sola reunión, cambiar cadencias o dejar de generar una (migración `20261204000000_consolas_configuracion_rutina`). | Pantalla 7b, ruta `director/configuracion`, pestaña "Configuración" después de Estadísticas. |
| Tres funciones, solo directores: `consolas_config_cartera`, `consolas_config_plan` y `consolas_config_guardar`. `rutina_config` (reglas vigentes y reemplazadas) solo se lee. | Errores `P0001` con hint `sin_acceso`, `config` o `semana`: se muestra el mensaje de la base. |
| Los cambios aplican desde la próxima semana; la semana en curso nunca cambia. Nada se borra: una regla nueva reemplaza la anterior y queda en el historial. | La pantalla lo dice en el subtítulo y en cada confirmación. |
| Una fila de la rutina puede cubrir varios proyectos (`rutina_instancias.proyecto_ids`) y saber qué regla la produjo (`config_id`). La app solo los lee. | Rutina: nombre de la reunión, cliente y "· N proyectos" con los nombres en el tooltip. La actividad derivada de una reunión agrupada elige uno de sus proyectos, o ninguno. La cartera (Compromisos y Propuestas) incluye los proyectos de `proyecto_ids`. |
| Los nombres de esos proyectos salen de la lista madre `Proyectos` (solo `id` y `Nombre`). | `Proyectos` entra a `TablaLectura`. |
| "Mini-sesión por disparador" no sale en el plan: la crea el CSA cuando ocurre. | Pregunta 3 resuelta. |

**3 dic 2026 (altas y retiros del catálogo):**

| Decisión | Efecto en el plan |
|---|---|
| Axel aplicó `20261204010000_consolas_catalogo_altas_bajas`, probada contra el generador real. La app no escribe migraciones para esto (la que propuso la app, `20261205000000_consolas_catalogo_editable`, se retiró del repo sin aplicarse). | Tipos regenerados; la app solo construye la pantalla. |
| Cinco funciones, solo directores (rechazan al conector, hint `sin_acceso`; validación con hint `catalogo` o `config`, se muestra el mensaje de la base): `consolas_catalogo_agregar`, `_retirar` y `_reactivar` para todos los CSA, y `consolas_config_quitar_de_csa` / `consolas_config_devolver_a_csa` para uno. Motivo obligatorio en todas, salvo al devolver. | Entran a `FuncionConsola`; `rutina_catalogo_cambios` (historial, solo lectura) entra a `TablaLectura`. |
| `consolas_config_plan` trae `quitada_del_csa`; `rutina_catalogo.vigente_desde` (null = siempre) dice desde qué semana se genera una nueva o reactivada. | "Desde S50" en el estado; aviso de quitada en la rutina del CSA. |
| Configuración tiene dos partes: arriba "Catálogo de la rutina · todos los CSA" (Instancia, Cadencia, Unidad, La genera, Estado, "Retirar"; "Retiradas (n)"; "+ Agregar instancia"; "Historial del catálogo"), y abajo la rutina de cada CSA como tabla (Instancia, Cadencia, Clientes, "Editar"). | Pantalla 7b reescrita; las tarjetas se quitaron. "Editar" abre lo que se le genera hoy al CSA, con "Quitar de este CSA" al pie. |
| Mientras una instancia está quitada a un CSA, sus selects y "Ajustar reuniones" se apagan; sus reglas por cliente se quedan y vuelven a aplicar al devolverla. En cartera, "No se genera" y "Quitar de este CSA" son la misma regla y muestran el mismo aviso. | Aviso "Quitada a {CSA} desde … · motivo · quién" con "Volver a agregar". |
| El historial de la rutina nunca se filtra por `rutina_catalogo.activo`: Rutina, Compromisos y Estadísticas siguen mostrando las filas pasadas de una retirada. Solo el catálogo de Configuración y "Aplicar también a" usan `activo`. | Revisado: ninguna de esas pantallas filtra por `activo`. "Aplicar también a" ahora solo lista activas. |

**3 dic 2026 (compromisos acordados en vivo):**

| Decisión | Efecto en el plan |
|---|---|
| Axel aplicó `20261204020000_consolas_propuestas_sin_nota` y `20261204030000_consolas_vincular_nota`. Claude registra compromisos que el CSA le dicta en una junta (`origen = 'conversacion'`, con `contexto`) antes de que exista la nota de Gemini, y les vincula la nota al terminar. Siguen siendo propuestas: se completan, aceptan o descartan igual, con las mismas funciones. | Tipos regenerados; ni funciones ni migraciones nuevas en la app. |
| En lo acordado en vivo, `documento_id`, `documento_url` y `documento_titulo` son null hasta que se vincula la nota. Al vincularla, la base llena esos campos y crea la propuesta de evidencia (`vinculo = true`). | Propuestas agrupa por `documento_id` y, sin nota, por `contexto` + `reunion_fecha`. Toda liga a la nota es a prueba de null. |
| Formato del detalle (corrección de Axel, 3 dic): bloques separados por una línea vacía, con las etiquetas "Contexto:", "Qué incluye:", "Entregable:", "Depende de:", "Hora:", "Cita de la nota: «…»", "Responsable propuesto:", "Fuente:" y "Nota de la reunión:". "Fuente:" es "{título de la nota} — {url}" (nota de Gemini), "acordado en conversación — {contexto} (sin nota de reunión)" (dictado sin nota) o "acordado en conversación — {contexto}" seguido, en el mismo bloque, de "Nota de la reunión: {título} — {url}". Si la nota se vincula después de aceptar, "Nota de la reunión" llega como bloque propio al final. | El detalle (Propuestas y Compromisos) lee esas etiquetas; la línea vacía cierra el campo. En "Fuente" y "Nota de la reunión", "{título} — {url}" se parte en la ÚLTIMA raya (los títulos traen " - ") y se muestra como liga con el título. |

**11 dic 2026 (para qué CSA es cada instancia y eliminar retiradas):**

| Decisión | Efecto en el plan |
|---|---|
| Axel aplicó `20261211000000_consolas_catalogo_alcance`. Una instancia del catálogo es para todos los CSA (`para_todos`) o solo para los de `rutina_catalogo_csas` (solo lectura; se usan las filas con `activo = true`). Se elige al agregarla y se cambia después con `consolas_catalogo_alcance` (motivo obligatorio). Un CSA que se agrega la recibe desde la próxima semana; uno que se quita deja de recibirla en la generación del lunes. | "Para" en el catálogo, "Para quién" al agregar y "Cambiar CSA…" por fila. `consolas_config_plan` ya trae a cada CSA solo lo que le toca; la tabla de un CSA tampoco muestra las que no son suyas. |
| Una retirada se puede eliminar (`consolas_catalogo_eliminar`, motivo obligatorio): marca `eliminado_en`, sale de la Configuración y no se puede reactivar. Su fila y sus filas de rutina pasadas se quedan. Una activa no se puede eliminar. | Solo el catálogo de Configuración filtra `eliminado_en is null`. Rutina, Compromisos y Estadísticas nunca filtran por `eliminado_en` ni por `activo`. El historial del catálogo trae el nombre con cada cambio, así que los de una eliminada siguen con su nombre. |
| Historial del catálogo: acciones nuevas `alcance` ("Cambio de CSA") y `eliminacion` ("Eliminación"). Las funciones son solo de directores (hint `sin_acceso`); la validación llega con hint `catalogo` y se muestra tal cual. | Etiquetas nuevas; ningún hint nuevo. |

**11 dic 2026 (mini-sesión: instancias por evento):**

| Decisión | Efecto en el plan |
|---|---|
| Axel aplicó `20261211010000_consolas_mini_sesion`. El CSA crea una instancia por evento en la semana en curso con `consolas_crear_por_evento(p_catalogo_id, p_disparador, p_motivo, p_proyecto_id?, p_cliente_nombre?)`; regresa `instancia_id`, `semana`, `nombre`, `cliente_nombre`, `proyecto_nombre` y `ocurrencia`. `consolas_mis_proyectos()` da su cartera (`cliente_nombre`, `proyecto_id`, `proyecto_nombre`). | Las dos entran a `FuncionConsola`. Botón "Nueva mini-sesión" en la Rutina del CSA (pantalla 1). Pregunta 3 construida. |
| `rutina_instancias` gana `disparador` (`bandera_roja`, `pedido_fuera_de_rutina`, `evento_de_mercado`, `crisis`, `otro`), `motivo_creacion` (hasta 500) y `ocurrencia` (la segunda del mismo proyecto o cliente en la semana es 2). | Chip del disparador junto al nombre, "qué pasó" debajo y "(2)" en el nombre, en la Rutina del CSA y del director, en el panel y en "Ligar a la rutina" de Propuestas. |
| Qué instancias ofrece: `rutina_catalogo` con cadencia `por_evento`, `activo`, sin `eliminado_en`, `vigente_desde` nulo o ya empezado, y `para_todos` o asignada al CSA en `rutina_catalogo_csas` (`activo`). La base revisa lo mismo al crear. | La app filtra igual (y por `rol = 'csa'`). No filtra por `desde_semana` de la asignación: si la base no la acepta, se ve su mensaje. |
| Errores: P0001 con hint `por_evento` (validación) o `sin_acceso`; el mensaje de la base se muestra tal cual. | `por_evento` entra a los hints con mensaje propio. |
| Bandera roja y Crisis van con estilo de atención; las demás, neutras. Por §3.8 la Rutina sigue en marino y gris: "atención" es el chip con borde y barra izquierda marino oscuro, sin rojo ni ámbar. | `.c-pill--atencion` en los estilos compartidos. |

---

## 1. Lo que hay hoy

### 1.1 Versión y estructura

- **Stack:** Angular 20.3 (`@angular/core ^20.3.20`), TypeScript 5.9, PrimeNG 20,
  `@supabase/supabase-js` 2.105. Compila con el builder `application` (esbuild) y prueba
  con Karma/Jasmine.
- **Arranque:** la app es standalone. Arranca con `bootstrapApplication` en
  `src/main.ts`; las rutas viven en `src/app/app.routes.ts`. Las secciones se cargan con
  `loadChildren` (archivos `*.routes.ts`) y `loadComponent`.
- **Rutas:**
  - `/login` carga `pages/public/public.routes.ts`.
  - `/dashboard` carga `pages/private/private.routes.ts` con `GuardianGuard`, dentro de
    `DashboardLayoutComponent`. El menú lateral sale de
    `pages/private/shared/data/menu.json`. Hijas:
    - `home`, `revenue-management`, `product-definition`, `marketing`, `ia`.
    - `sales-tools` y `alertas`, ambas con `revoreAuthGuard`.
    - `consolas` (nueva, fase 0).
    - `admin/users`, con `adminGuard`.
  - Rutas públicas: `/revore/auth/callback`, `/revore/access-denied` y `/oauth/consent`.
- **Alias de TypeScript:** `@core`, `@shared`, `@private`, `@public`, `@revore`,
  `@environments` y, desde la fase 0, `@consolas`.

### 1.2 Login: dos caminos, los dos son Supabase Auth

| Camino | Cómo funciona | ¿Queda sesión de Supabase en el navegador? |
|---|---|---|
| Correo y contraseña | `LoginComponent` llama `POST {apiUrl}/api/auth/login`. El backend llama `sign_in_with_password` y regresa los tokens; el front guarda solo `user` y `roles` en `sessionStorage`. | **No.** Por eso las consolas exigen Google (decisión 1). |
| Google | `signInWithOAuth`, luego `/revore/auth/callback`: PKCE, revisión del dominio `@revore.mx` y upsert en `app_users`. La sesión queda en `localStorage` con la clave `revore_ss_auth`. | **Sí.** |

- **`GuardianGuard`:** `/dashboard/sales-tools` y `/dashboard/consolas` exigen sesión de
  `supabase-js` en lugar de la cookie del backend. Si no la hay, mandan a `/login`.

### 1.3 Cómo habla la app con Supabase

- **Navegador con la sesión del usuario.** Es el único cliente del front:
  `SupabaseService` (`src/app/pages/revore-self-service/services/supabase.service.ts`).
  Lo usan Sales Tools, Alertas, el callback de Google y, ahora, las consolas.
- **Llave pública sin sesión.** Ya no queda ninguno en el front (`71204ac`).
- **Backend con service role.** `revo-app-be` (FastAPI) valida el JWT del usuario y
  consulta con service role. Lo usan IA, Marketing, Product definition, Inventario, la
  ejecución de alertas y el Excel del historial. **Las consolas no lo usan.**
- **Llaves.** No hay llave secreta ni de service role en el front.

### 1.4 Qué pantalla usa qué tabla

| Pantalla | Ruta | Tablas (vía) |
|---|---|---|
| Login | `/login` | Supabase Auth y `app_users`, ambas desde el backend |
| Callback de Google | `/revore/auth/callback` | upsert en `app_users` (sesión) |
| Guard de Sales Tools y Alertas | — | `self_service_allowed_emails` (sesión) |
| Sales Tools · Dashboard | `sales-tools/dashboard` | `executions` (sesión) |
| Sales Tools · Generar | `sales-tools/generar` | lee `developers`, `developer_groups`, `sub_projects`, `report_types`; inserta en `executions` y `schedules` (sesión) |
| Sales Tools · Programaciones | `sales-tools/programaciones` | `schedules` con alta, cambio y borrado (sesión) |
| Sales Tools · Historial | `sales-tools/historial` | `executions`, `developers` (sesión); el Excel sale del backend |
| Sales Tools · Configuración | `sales-tools/configuracion` | `Metas` y `Origenes` con alta, cambio y borrado; lee `Desarrolladores`, `Proyectos`, `Categorias`, `Referencias_plataformas` (sesión) |
| Alertas | `alertas/*` | `alerts`, `alert_executions`, `Proyectos` (sesión); ejecutar va por el backend |
| IA, Marketing, Product definition, Inventario | varias | backend con service role |
| **Consolas · acceso (fase 0)** | `consolas` | `consola_usuarios` (fila propia) y `rpc('consolas_semana_actual')` (sesión) |
| **Consolas · Rutina (fase 1)** | `consolas/csa/rutina` | lee `rutina_instancias`, `rutina_catalogo`, `rutina_catalogo_csas` (las suyas), `escalamientos` y `consola_usuarios` (director: lista de CSAs); actualiza `rutina_instancias`, inserta en `actividades` y crea las por evento con `rpc('consolas_crear_por_evento')` y `rpc('consolas_mis_proyectos')` (sesión) |

**Metas (Sales Tools · Configuración):** usa la sesión del usuario. `updateMeta` y
`deleteMeta` piden `.select('id')` y tratan 0 filas como error, porque RLS bloquea sin
avisar. Las consolas generalizan ese patrón (§3.4).

**`rutina_instancias`:** ninguna pantalla de este repo ni `revo-app-be` la escribía. La
escribe el generador de la base (`consolas_generar_semana()`). Si hay otro escritor con la
llave maestra, no se sabe cuál es; el sellado ya impide que edite semanas pasadas.

### 1.5 Lo que hay en la base hoy (según Axel, 25 nov)

- **`consola_usuarios`:** 8 directores y 5 CSAs (Carlos, Enrique, Gina, Nailyn,
  Sebastián). Su `csa_nombre` es como aparecen en `rutina_instancias`.
- **`rutina_instancias`:** la semana `2026-S48` está generada para los 5 CSAs, con filas
  por cartera, por cliente y por proyecto, cada una con `cliente_nombre`,
  `proyecto_nombre` y `proyecto_id`.
- **`rutina_proyectos_ajustes`** (`usuario_id`, `proyecto_id`, `tipo` 'excluir' |
  'incluir', `motivo`, `activo`): qué proyectos lleva de verdad cada CSA. Staff lee y el
  director escribe. La pantalla para administrarla viene después de v1.
- **Generador:** `public.consolas_generar_semana()`, con pg_cron, los lunes a las 12:00
  UTC (6:00 en el centro de México). Los usuarios no lo pueden llamar.
- **Semana en curso:** `public.consolas_semana_actual()`, que la app llama por RPC.

---

## 2. Lo que piden los specs (lo que condiciona el diseño)

**Tablas y permisos:**

- **Cajones de operación:** staff lee, crea y actualiza, y nadie borra.
  - `rutina_instancias`, `actividades`, `semaforo_semanal`, `escalamientos`.
  - `responsables`, `expedientes`, `bitacora`.
- **Catálogos del estándar:** staff lee y solo el director crea y edita.
  - `rutina_catalogo`, `semaforo_reglas`, `reglas_escalamiento`.
  - `checklist_plantillas`, `checklist_actividades`, `asignacion_csa_cliente`.
  - `rutina_proyectos_ajustes`.
- **Directorio `consola_usuarios`:** cada quien ve su fila y el director ve y edita todas.
  No hay borrado: se pone `activo = false`.
- **Fuera de v1** (estándar del director sin firmar): `entregables_catalogo`,
  `gates_autonomia`, `gates_ciclos`, `auditorias_muestras` y la rutina con
  `rol = 'director'`.

**Reglas del estándar:**

- **El candado tiene dos partes:**
  - CHECK `candado_evidencia`: "hecha" exige evidencia o `sin_hallazgos`.
  - Trigger (hint `candado`): exige al menos una actividad derivada, o `sin_hallazgos` con
    justificación escrita.
- **Sellado:** las semanas pasadas no se editan. Aplica solo a `rutina_instancias`.
- **Escalamientos:**
  - Cerrar exige `resolucion` (CHECK `cierre_con_explicacion`).
  - Solo un director puede cerrar un escalamiento o modificar uno cerrado (hint
    `escalamiento`).
- **Saltar:** exige motivo (CHECK `salto_con_motivo`).
- **Una instancia por semana:** `una_por_semana` es único sobre `(catalogo_id, semana,
  csa_nombre, cliente_nombre, proyecto_nombre, contraparte_nombre)`, con
  `NULLS NOT DISTINCT`.
- **Nadie borra. Nunca PII de leads.**

**Identidad y semanas:**

- **Lista madre cerrada:** `cliente_nombre` es `Desarrolladores."Desarrollador"`,
  `proyecto_nombre` es `Proyectos."Nombre"` y toda fila trae `proyecto_id`. En la UI el
  cliente y el proyecto se eligen de la lista madre; nunca se teclean.
- **Semana:** formato `2026-S48`, semana ISO, siempre con dos dígitos. La semana en curso
  la da la base.

**Mockups:**

- **CSA:** 6 pantallas: 01 Portafolio, 02 Cliente, 03 Compromisos, 04 Rutina,
  05 Plantillas y 06 Estadísticas. El LEEME pide construir primero la 04 y luego la 03.
- **Director (v2):** 11 pantallas. En v1 entran solo Portafolio hoy, Escalamientos y
  Actividades.

---

## 3. Arquitectura

### 3.1 Dónde vive

`[0]`, `[1]`, `[2]` marcan la fase en que se construyó; `[P]`, el panel de propuestas (2 dic).

```
src/app/pages/private/pages/consolas/
├── consolas.routes.ts                  [0] carga perezosa, shell, guard; '' → csa/rutina
├── shell/                              [0] encabezado, aviso PRUEBA, pestañas, estilos
│   └── navegacion.ts                   [0] pestañas por rol; cada fase agrega las suyas
├── sin-acceso/                         [0] motivos: sin sesión, sin alta, inactivo, cliente, error
├── nucleo/
│   ├── supabase.types.ts               [0] salida de `supabase gen types` (generado, no se edita)
│   ├── tipos.ts                        [0] Fila<'tabla'>, roles, perfil, constantes PRUEBA
│   ├── sesion-consola.service.ts       [0] perfil y semana en curso como signals
│   ├── guards.ts                       [0] consolaSesionGuard, consolaRolGuard
│   ├── rutas.ts                        [0]
│   ├── resultado.ts                    [0] Resultado<T>
│   ├── errores.ts (+ spec)             [0] traductor de errores
│   └── semana.ts (+ spec)              [0] semanas ISO para mostrar y navegar
├── datos/
│   ├── cliente-consola.service.ts (+ spec) [0] lista blanca, sin delete/upsert, helpers
│   ├── usuarios.repo.ts                [0] fila propia; [1] CSAs activos (director)
│   ├── calendario.repo.ts              [0] semana en curso por RPC
│   ├── rutina.repo.ts                  [1] catálogo, instancias, hecha, saltada, casillas,
│   │                                       reabrir, proyectos del CSA en la semana
│   ├── actividades.repo.ts             [1] derivadas; [2] abiertas, cerradas (paginadas),
│   │                                       crear y actualizar
│   ├── responsables.repo.ts            [2] activos y alta (sin correo ni teléfono)
│   ├── propuestas.repo.ts              [P] propuestas y corridas (lectura) y las 4 funciones
│   ├── escalamientos.repo.ts           [1] vivos de un CSA (lectura); fase 5 escribe
│   ├── semaforo.repo.ts                fase 3
│   ├── expedientes.repo.ts             fase 3
│   └── catalogos.repo.ts               fase 4
├── compartido/
│   ├── aviso-error/                    [0] aviso en línea
│   ├── confirmacion/                   [1] diálogo de confirmación (<dialog> nativo)
│   ├── form-actividad/                 [1] alta de actividad (4 elementos) y sus reglas (+ spec)
│   ├── selector-responsable/           [1] elegir o dar de alta una persona
│   ├── selector-csa/                   [1] selector de CSA del director
│   ├── vista-csa.service.ts            [1] de quién es la consola y sus proyectos
│   ├── responsables.service.ts         [1] lista de personas en caché
│   ├── propuestas-pendientes.service.ts [P] contador de la pestaña "Propuestas"
│   └── estilos/_consolas.scss          [0] tokens y clases; [1] notas, estados, campos;
│                                           [2] KPIs y filtros
├── csa/
│   ├── rutina/                         [1] pantalla, panel de instancia, lógica (+ spec)
│   ├── compromisos/                    [2] pantalla, panel de actividad, lógica (+ spec)
│   ├── propuestas/                     [P] pantalla, nota, fila de evidencia, tarjeta, lógica (+ spec)
│   └── semaforo/ portafolio/ cliente/ plantillas/ estadisticas/
├── director/   portafolio/ escalamientos/
└── configuracion/
```

### 3.2 Rutas (en orden de entrega)

Todas cuelgan de `/dashboard/consolas`:

| # | Ruta | Pantalla | Mockup | Roles | Fase |
|---|---|---|---|---|---|
| — | `''` | Redirige a `csa/rutina` (los dos roles). Cuando exista `director/portafolio` (fase 5), el director irá ahí | — | csa, director | 1 |
| — | `sin-acceso` | Para quien no tiene sesión de Supabase o fila activa | — | fuera del guard | 0 |
| 1 | `csa/rutina` | Rutina de la semana | CSA 04 | csa, director | 1 |
| 2 | `csa/compromisos` | Compromisos y actividades | CSA 03 | csa, director | 2 |
| 2b | `csa/propuestas` | Propuestas de Claude (notas de Gemini), con contador de pendientes en la pestaña | instrucciones del 2 dic | csa, director | 2 dic |
| 3 | `csa/semaforo` | Captura del semáforo semanal | sin mockup | por definir (pregunta 4) | 3 |
| 4 | `csa/portafolio` | Portafolio | CSA 01 | csa, director | 3 |
| 5 | `csa/cliente/:desarrolladorId` | Expediente del cliente | CSA 02 | csa, director | 3 |
| 6 | `csa/plantillas` | Plantillas: el estándar | CSA 05 | csa lee y aplica; director además importa | 4 |
| 7 | `director/estadisticas` | Estadísticas (pestaña después de Rutina) | CSA 06 | director | 3 dic |
| 7b | `director/configuracion` | Configuración de la rutina (pestaña después de Estadísticas) | instrucciones del 3 dic | director | 3 dic |
| 8 | `director/portafolio` | Portafolio hoy | Director 1 | director | 5 |
| 9 | `director/escalamientos` | Escalamientos | Director 2 | director | 5 |
| 10 | `director/actividades` | Actividades (reusa la 2, sin filtro de CSA) | Director 4 | director | 5 |
| 11 | `configuracion` | Usuarios de las consolas, solo lectura | Revo OS | director | 6 |

- **Parámetros de consulta:** la semana va como `?semana=2026-S48`. Cuando el director
  mira la consola de un CSA, se agrega `?csa=Gina`. Las pestañas del director conservan
  `?csa=` al cambiar de pantalla (15 dic); los demás parámetros (semana, filtros,
  actividad) son de cada pantalla y no pasan.
- **Menú:** la entrada "Consolas" de `menu.json` apunta a `/dashboard/consolas`. Es
  visible para todos; el guard decide qué se muestra.

**Fuera de v1:**

- Hasta que se firme el estándar del director: Mi rutina del director, Sesión con el CSA,
  Gates de autonomía y Auditoría de muestras.
- Analytics, Planificador de trabajo y RRHH del cliente (estándar v2 sin firmar), y
  Biblioteca.
- Los traspasos al copiloto ("… con el copiloto →").
- La consola del cliente y el modo noche.
- Editar el catálogo de la rutina desde la app.
- Cancelar actividades, hasta que exista la columna del motivo.
- Evidencia por archivo, hasta que existan las políticas de Storage.
- Altas y cambios de usuarios desde la app.
- La pantalla del director para `rutina_proyectos_ajustes`.

### 3.3 Guards y sesión

Son dos guards y los dos son de experiencia de uso. La autorización real la hacen RLS y
los triggers.

1. **`consolaSesionGuard`** (`canActivateChild` en el padre, así corre en cada
   navegación dentro de la consola):
   - Llama `supabase.auth.getSession()`. Sin sesión → `sin-acceso?motivo=sin_sesion`, que
     pide entrar con Google y ofrece ir a `/login`.
   - Lee la fila propia con
     `consola_usuarios.select('id, correo, nombre, rol, csa_nombre, activo').eq('id', user.id).maybeSingle()`,
     que permite la política `consola_usuarios_ve_propio`.
   - Sin fila → `sin_alta`. `activo = false` → `inactivo`. Rol `cliente` → `cliente` (no
     hay consola del cliente en v1). Falla de la consulta → `error`, con el aviso y
     "Reintentar".
   - Guarda el perfil en `SesionConsolaService` como signal. El perfil queda en caché por
     usuario y se limpia en `onAuthStateChange` cuando cambia el usuario o cierra sesión.
   - Con el perfil listo, pide la semana en curso a la base.
2. **`consolaRolGuard(...roles)`** (`canActivate` en cada pantalla, por ejemplo
   `consolaRolGuard('csa', 'director')`). Si el rol no está permitido, manda a Inicio.

**Reglas por rol:**

- **CSA:** en su consola, el filtro `csa_nombre` queda fijo en el suyo.
- **Director:** tiene un selector de CSA. Cuando mira la rutina de otro CSA, la pantalla
  es de solo lectura.
- **Ojo:** RLS deja que cualquier staff lea y actualice cualquier fila de consola. El
  filtro por CSA es de pantalla, no de seguridad (pregunta 5).
- **CSA de prueba:** si `csa_nombre = 'PRUEBA'`, el shell muestra un aviso fijo "PRUEBA"
  bajo el encabezado.
- **El director no ve a `PRUEBA` por omisión:** en selectores de CSA, vistas y
  estadísticas del director se excluye `csa_nombre = 'PRUEBA'`, salvo que marque "Incluir
  el CSA de prueba".

### 3.4 Capa de acceso a datos

Construida en la fase 0 (`datos/cliente-consola.service.ts`):

1. **Un solo cliente:** `inject(SupabaseService).db`, tipado con los tipos generados.
   - No se crea ningún otro `createClient` ni se agregan llaves a `environment`.
   - Ningún dato de consola pasa por el backend.
2. **Listas blancas:** nombrar otra tabla o función no compila. Las listas crecen con
   cada fase, cuando la pantalla que las usa existe. Después de la fase 2:
   - `tabla(nombre: TablaConsola)` (select, insert y update): `rutina_instancias`,
     `actividades`, `responsables`.
   - `lectura(nombre: TablaLectura)` (solo select): `consola_usuarios`,
     `rutina_catalogo`, `escalamientos`, `propuestas_claude`, `propuestas_corridas`,
     `rutina_config`, `rutina_catalogo_cambios` y `Proyectos`. Aquí van los catálogos, el directorio y lo que la app
     no escribe directo. Los proyectos de la cartera salen de la rutina del CSA
     (decisión 13); de `Proyectos` solo se leen `id` y `Nombre`, para nombrar los
     proyectos de una reunión agrupada (`proyecto_ids`). `Desarrolladores` no hace falta.
   - `funcion(nombre: FuncionConsola)`: `consolas_semana_actual`,
     `consolas_editar_propuesta`, `consolas_evidencia_de_nota`,
     `consolas_aceptar_propuesta`, `consolas_descartar_propuesta`,
     `consolas_estadisticas`, `consolas_config_cartera`, `consolas_config_plan`,
     `consolas_config_guardar`, `consolas_config_quitar_de_csa`, `consolas_config_devolver_a_csa`,
     `consolas_catalogo_agregar`, `consolas_catalogo_retirar`
     y `consolas_catalogo_reactivar`. Las propuestas solo cambian por sus cuatro
     funciones; la base rechaza cualquier UPDATE directo. Las reglas de la rutina, solo
     por `consolas_config_guardar` y quitar o devolver a un CSA; el catálogo, solo por las
     tres `consolas_catalogo_*`.
3. **Sin borrar ni upsert:** `tabla()` regresa el query builder sin `delete` ni `upsert`
   y `lectura()` uno con solo `select`. Una prueba lo revisa al compilar.
4. **Columnas explícitas:** cada `select` nombra sus columnas, sin `*`.
5. **Escrituras sin optimismo:** la pantalla manda el cambio, espera la fila que regresa
   la base y pinta esa fila.
6. **Toda escritura pide la fila de vuelta:** `escribirUna(… .select(COLS).maybeSingle())`
   y `escribirVarias(…, esperadas)`. 0 filas, o menos de las esperadas, es el error
   "sin efecto".
7. **Resultado tipado:**
   `Resultado<T> = { ok: true; datos: T } | { ok: false; error: ErrorConsola }`. Las
   pantallas nunca ven un `PostgrestError` crudo, y las excepciones de red tampoco se
   escapan.
8. **Tipos:** salen de `supabase gen types` en `nucleo/supabase.types.ts` (generado, no se
   edita a mano); las pantallas usan `Fila<'tabla'>`, `Alta<'tabla'>` y
   `Cambios<'tabla'>`. Los `select` usan un solo literal de columnas para que supabase-js
   infiera el tipo de la fila. Para regenerar:

   ```
   npx supabase gen types typescript --project-id xujscamqorwckpqamnie --schema public > src/app/pages/private/pages/consolas/nucleo/supabase.types.ts
   ```

   En PowerShell 5.1, usar `| Out-File -Encoding utf8 <ruta>` en lugar de `>`.
9. **Estado de pantalla:** signals de Angular más métodos `async` por pantalla, sin
   librerías nuevas.
10. **Paginación:** por rango en `actividades` y `bitacora`, que son las que crecen.
11. **Agregados** (cumplimiento, rachas, portafolio): en el navegador, porque son pocas
    filas. Si existen las vistas `v_*` con `security_invoker`, se usan esas (pregunta 8).

Métodos de la fase 1, en `rutina.repo.ts`:

```ts
catalogo(): Promise<Resultado<CatalogoRutina[]>>
instanciasDeSemana(semana: string, csaNombre: string): Promise<Resultado<InstanciaRutina[]>>
marcarHecha(id: string, cierre: { evidenciaUrl?: string; sinHallazgos: boolean; justificacion?: string }): Promise<Resultado<InstanciaRutina>>
saltar(id: string, motivo: string): Promise<Resultado<InstanciaRutina>>
marcarDias(id: string, dias: Record<string, boolean>): Promise<Resultado<InstanciaRutina>>
// 11 dic: mini-sesión
porEventoPosibles(usuarioId: string): Promise<Resultado<{ catalogo: CatalogoPorEvento[]; asignadas: string[] }>>
misProyectos(): Promise<Resultado<ProyectoMio[]>>
crearPorEvento(n: NuevaPorEvento): Promise<Resultado<PorEventoCreada>>
```

`marcarHecha` solo manda los campos que trae el cierre: no borra una evidencia o
justificación que ya estuviera guardada.

### 3.5 Errores de la base

`traducirError(error)` (`nucleo/errores.ts`) convierte cualquier error en un
`ErrorConsola { tipo, titulo, mensaje, campo?, codigo?, restriccion?, detalleTecnico? }`.
El texto para la persona es propio de la consola; el `message` original va plegado en el
detalle técnico.

| Señal de la base | Tipo | Qué ve la persona | Qué hace la pantalla |
|---|---|---|---|
| `hint = 'sellado'` (P0001) | sellado | "Las semanas pasadas no se editan. Lo que ya se registró queda como histórico." | Recarga la fila y deja la semana en solo lectura |
| `hint = 'candado'` (P0001) | candado, campo actividad | "Registra al menos una actividad que salga de esta junta, o marca «sin hallazgos» y escribe la justificación." | Abre el panel en la actividad derivada |
| `hint = 'escalamiento'` (P0001) | escalamiento | "Solo un director puede cerrar un escalamiento o cambiar uno que ya está cerrado." | Nada más |
| 23514 `candado_evidencia` | candado, campo evidencia | "Agrega la liga del reporte o la minuta, o marca «sin hallazgos»." | Foco en la evidencia |
| 23514 `salto_con_motivo` | validación, campo motivo | "Escribe el motivo para saltarla." | Foco en el motivo |
| 23514 `cierre_con_explicacion` | validación, campo resolución | "Escribe la resolución." | Foco en la resolución |
| 23514 otro | validación | "La base rechazó el cambio por una regla de validación." | Nada más |
| 23505 `una_por_semana`, `un_escalamiento_vivo`, `un_color_por_semana`, otro | duplicado | "Ya existe…" con el caso concreto | Recarga la lista |
| 42501 o "row-level security" | permiso | "Tu usuario no tiene permiso para hacer este cambio." | Nada más |
| La escritura regresa 0 filas, o `PGRST116` | sin efecto | "La base no aplicó el cambio: la fila ya no existe o tu usuario no tiene permiso sobre ella. Recarga la página." | Recarga |
| `PGRST301/302/303`, 401 o "JWT" | sesión | "Tu sesión venció. Vuelve a entrar con Google." | Manda a `/login` |
| Falla de red | red | "No hubo conexión con la base. Si estabas guardando, el cambio no se aplicó." | Botón para reintentar |
| Cualquier otro | desconocido | "La base respondió con un error inesperado." con el código | Detalle técnico plegado |

- **El hint manda:** se revisa antes que el SQLSTATE. Un CHECK de Postgres siempre llega
  como 23514, no como P0001, así que la parte del candado que es CHECK se reconoce por el
  nombre del constraint.
- **Cómo se muestra:** `app-aviso-error`, un callout en línea junto a la fila o el
  formulario que falló, con fondo `#F7F8FA` y borde izquierdo marino de 3px. No se usa
  un toast para errores; el toast queda solo para confirmar éxitos.
- **Prevención:** la UI deshabilita lo que sabe que va a fallar (editar una semana pasada,
  marcar hecha sin liga ni «sin hallazgos», saltar sin motivo). Esa validación nunca
  reemplaza al trigger: si no coinciden, gana la base y se muestra su error.
- **Lo que la UI no adelanta:** la regla de "al menos una actividad derivada" cruza tablas
  y la juzga el trigger. La pantalla avisa cuántas derivadas hay, pero deja enviar; si
  falta, se ve el error `candado` de la base y se abre el formulario de la actividad.

### 3.6 Semanas y fechas

- **Semana en curso:** la da la base con `rpc('consolas_semana_actual')`. La app no la
  calcula.
- **`nucleo/semana.ts`:** solo para mostrar y navegar. Tiene `semanaDeFecha`, `rangoDe`
  (`2026-S48` → lun 23 – dom 29 nov), `semanaAnterior`, `semanaSiguiente`,
  `parsearSemana`, `semanasDelAnio`, `compararSemanas` y `etiquetaRango`. Trabaja con
  fechas de calendario sobre UTC, sin dependencias nuevas.
- **Pruebas del cambio de año** (2026 tiene 53 semanas): 31 dic 2026 → `2026-S53`,
  1 ene 2027 → `2026-S53`, 4 ene 2027 → `2027-S01`.
- **Sellado:** lo decide el trigger y aplica solo a `rutina_instancias`.
- **Fechas de plantilla:** `vence = fecha_hito + dias_vs_hito`, o `fecha_fija` si la
  trae, con fechas de calendario sin horas.

### 3.7 Evidencias

- **v1: solo URL.** El campo acepta una liga `https://` (reporte, minuta, carpeta de
  Drive) y se guarda en `evidencia_url`.
- **Aviso fijo en el panel:** "No pongas ligas a bases de leads ni a datos de compradores."
- **Después de v1:** subir archivos al bucket `evidencias` con la sesión del usuario,
  cuando existan las políticas de Storage (migración en §5).

### 3.8 Marca y estilos

- **Tokens:** variables CSS bajo `.consola`, tomadas de `src/theme/_theme.scss` (la misma
  paleta de Revo OS). Están en `compartido/estilos/_consolas.scss`, que el shell carga una
  sola vez con `ViewEncapsulation.None`.

  | Token | Hex | Uso |
  |---|---|---|
  | `--c-marino` | `#2E3C59` | Dominante: botones, encabezados de tabla, pestaña activa |
  | `--c-marino-oscuro` | `#111B30` | Títulos, aviso PRUEBA |
  | `--c-texto-2` | `#3E5170` | Texto secundario |
  | `--c-acero` | `#657A9B` | Labels y metadatos |
  | `--c-niebla` | `#D5D5DD` | Bordes de controles |
  | `--c-borde` | `#E8E9ED` | Bordes horizontales |
  | `--c-panel` | `#F7F8FA` | Filas alternas y avisos |
  | `--c-acento` | `#DD7244` | Solo la barra de 3px del encabezado |

- **Naranja:** una sola barra de 3px por página, junto al título del encabezado de la
  consola. Los títulos de cada pantalla van en marino. Errores y avisos usan marino.
  **Excepción (Axel, 2 dic):** las marcas "Falta" de las tarjetas de Propuestas van en
  naranja RevoRE, con texto marino oscuro para que se lean.
- **Semáforo:** los colores de la app (`$aux-color` de `src/theme/_theme.scss`:
  success, warning, error) como tokens `--c-verde`, `--c-ambar`, `--c-rojo`. Los usa
  Estadísticas; Rutina y Compromisos siguen en marino y gris. La app no tiene modo
  oscuro: si llega, se redefinen los tokens y nada más cambia.
- **Tipografía:** Inter, ya cargada en `src/theme/_fonts.scss`. Pesos: 800 títulos,
  700 subtítulos, 400 cuerpo y 600 labels; labels en mayúsculas de 11px.
- **Clases compartidas:** `c-label`, `c-titulo-seccion`, `c-tarjeta`, `c-datos`,
  `c-vacio`, `c-boton` (`--secundario`), `c-aviso` y `c-tabla`. Los SCSS de cada pantalla
  quedan chicos por el presupuesto de `angular.json` (aviso a 6 kb, error a 10 kb).
- **Textos:** en español y sobrios. Los términos de la industria van en inglés: lead,
  funnel, dashboard, CRM, scorecard, pipeline.

### 3.9 Lo que la app no hace

- **Llaves:** no usa service role ni llave secreta, y no manda escrituras de consola al
  backend.
- **Procesos automáticos:** no genera la rutina del lunes ni detecta escalamientos; eso
  corre en la base. Si una semana no tiene filas, la pantalla lo dice: "La rutina de la
  semana se genera los lunes a las 6:00 (hora del centro de México)."
- **Borrado:** no borra filas ni archivos. Las cosas se saltan o se descartan con motivo.
- **Datos personales:** no lee ni escribe leads, compradores ni datos personales de
  clientes finales. `responsables` guarda personas de trabajo (gerentes, agencias), que
  el estándar sí permite.
- **SQL:** no corre SQL. Si a la base le falta algo, va como archivo en
  `supabase/migrations/` para que Axel lo revise y lo aplique.

---

## 4. Pantallas

### Consola del CSA

**1. Rutina de la semana (mockup 04) · fase 1, construida**

- **Lee:**
  - `rutina_instancias` de la semana y del CSA: filas por cartera, por cliente y por
    proyecto, en ese orden y luego por el orden del catálogo.
  - `rutina_catalogo` completo (es chico): nombre, cadencia, unidad, día sugerido,
    `requiere_evidencia`, orden y notas.
  - Las `actividades` con `instancia_id` de esas filas.
  - Los `escalamientos` vivos del CSA (abiertos o en sesión), para el aviso de arriba.
  - Director: los `csa_nombre` activos de `consola_usuarios`, sin `PRUEBA` por omisión.
- **Escribe** (solo el CSA dueño, en la semana en curso o una futura):
  - `rutina_instancias.update`, sobre instancias pendientes:
    - hecha, con liga `https://` y al menos una actividad derivada, o con
      `sin_hallazgos` más justificación (la liga es opcional);
    - saltada, con motivo.
  - Casillas L–V de la rutina diaria (`dias`), una por clic. Siguen editables, pendiente
    o hecha, hasta que se selle la semana; solo una instancia saltada las fija. La
    rutina diaria se cierra como cualquier otra (con el candado); si se sella pendiente,
    cuenta como no hecha.
  - Reabrir (hecha o saltada → pendiente): solo el CSA dueño, solo en la semana en curso,
    con diálogo de confirmación. Las semanas pasadas siguen selladas: ahí no hay
    "Reabrir". De una hecha, la base limpia `hecha_en`; la evidencia, la justificación y
    las derivadas se conservan y el formulario arranca con ellas. De una saltada, se
    manda `motivo_salto = null` (el motivo solo se exige mientras está saltada) y el
    formulario precarga el motivo anterior para ajustarlo y volver a saltar, o marcarla
    hecha.
  - `actividades.insert` para la actividad derivada, con el formulario compartido de
    actividad: acción, rol del responsable, persona (opcional, de `responsables`), fecha y
    métrica de éxito, más `origen = 'rutina'`, `instancia_id` y
    `creado_por = 'csa:<csa_nombre>'`. Proyecto: el de la instancia si lo tiene; si no,
    uno opcional de los proyectos del CSA en su rutina de la semana en curso (por omisión
    "Ninguno"). Si el CSA es `PRUEBA`, el título se guarda con "[PRUEBA]".
- **En pantalla:**
  - KPI de cumplimiento (hechas entre total), saltadas y cuántas veces se usó
    "sin hallazgos".
  - Navegación por semana (`?semana=`): anterior, en curso y siguiente. Las pasadas se
    ven en solo lectura.
  - Estado por fila: Pendiente, Hecha o Saltada, en marino y gris (sin colores de
    semáforo, pregunta 10).
  - Un panel por fila con qué es, sus actividades derivadas y los formularios de cierre.
  - Director: selector de CSA (`?csa=`) y casilla "Incluir el CSA de prueba". Todo en
    solo lectura.
  - Errores esperados: `sellado`, las dos partes del candado, `salto_con_motivo`.
- **Nueva mini-sesión (11 dic):**
  - Botón "Nueva mini-sesión" junto a la navegación de semanas, solo para el CSA dueño en
    la semana en curso, y solo si le aplica al menos una instancia por evento (§0, 11
    dic). No aparece en semanas pasadas ni futuras, ni para el director.
  - Con una sola instancia por evento el botón abre su diálogo; con varias, un menú con el
    nombre de cada una.
  - Diálogo con el nombre de la instancia como título (y sus notas debajo):
    - "¿Qué la provocó?" (obligatorio): Bandera roja · Pedido fuera de rutina · Evento de
      mercado · Crisis · Otro.
    - Por proyecto: "Proyecto" (obligatorio) de `consolas_mis_proyectos`, agrupado por
      cliente. Por cliente: "Cliente" (obligatorio), los `cliente_nombre` distintos. Por
      CSA: nada que elegir. Con una sola opción, ya queda elegida.
    - "¿Qué pasó?" (obligatorio, hasta 500, con contador).
    - "Evidencia para cerrarla: el diagnóstico y la actividad o el escalamiento que salga."
    - Cancelar · Registrar. Si la base la rechaza, el diálogo se queda con su mensaje.
  - Al registrar: aviso "Mini-sesión registrada en {semana}", la fila aparece y se abre su
    panel. Se cierra como cualquier fila (candado, saltar con motivo, reabrir).
  - En la fila (CSA y director): chip del disparador junto al nombre (Bandera roja y
    Crisis con estilo de atención), "qué pasó" debajo en una línea (completo al pasar el
    mouse) y "(2)" en el nombre si `ocurrencia` > 1. El panel muestra "Qué la provocó" y
    "Qué pasó" completo.
- **Supuesto:** el generador ya aplica `rutina_proyectos_ajustes`; la pantalla no filtra
  con ella (pregunta 9).

**2b. Propuestas de Claude · construida el 2 dic**

Claude revisa las notas de Gemini del CSA y deja propuestas en `propuestas_claude`; no
escribe en la rutina ni en actividades. Nada se vuelve compromiso ni evidencia hasta que el
CSA lo acepta. Base: migraciones `20261127000000_consolas_propuestas_claude`,
`20261202000000_consolas_propuestas_v2` y `20261202010000_consolas_propuestas_editables`.

- **Lee:** pendientes del CSA; resueltas de los últimos 30 días (de 25 en 25, al abrir);
  su última corrida (`propuestas_corridas`); sus instancias de la semana en curso (para
  ligar, para evidencia y para su cartera); las instancias de otra semana que una
  propuesta referencie (solo para el nombre). Director: la última corrida de cada CSA.
- **Filtro de lectura (decisión 20, 2 dic):** las políticas `propuestas_claude_staff_lee`
  y `propuestas_corridas_staff_lee` dejan a todo el staff leer todo. Por eso el CSA
  siempre lee por `usuario_id` = el usuario conectado (propuestas, resueltas, última
  corrida y el contador de la pestaña). El director lee por el `csa_nombre` elegido, en
  solo lectura: la base le dejaría descartar, pero la pantalla no lo ofrece. Editar y
  aceptar son solo del dueño (lo revisan las funciones).
- **Escribe, solo con las cuatro funciones y la sesión del CSA dueño:**
  - `consolas_editar_propuesta`: solo las claves que cambiaron; `null` limpia
    (`instancia_id: null` = compromiso suelto).
  - `consolas_evidencia_de_nota`: "Usar como evidencia de…" en una nota sin evidencia.
  - `consolas_aceptar_propuesta`: con `p_id` y, si se eligió, `p_responsable_id`. Si la
    tarjeta tiene cambios sin guardar, primero se guardan.
  - `consolas_descartar_propuesta`: con motivo (la pantalla lo exige antes de enviar).
  - Sus errores (`P0001`, hint `propuesta`) se muestran tal cual, junto a la tarjeta.
- **En pantalla** (pestaña "Propuestas", antes de "Compromisos", con contador):
  - Encabezado: "Última revisión de Claude: fecha y hora · n notas · n propuestas" con la
    liga "Guía de configuración", o "Todavía no tienes una revisión programada" con
    "Cómo activarla". Las dos llevan a la guía (constante `GUIA_REVISION_CLAUDE` en
    `nucleo/enlaces.ts`), en pestaña nueva.
  - Pendientes agrupadas por nota, la reunión más reciente primero: título, fecha,
    "Abrir nota", "Aceptar todo".
  - Fila de evidencia: "Evidencia de: instancia" con selector (instancias de la semana en
    curso, pendientes y sin evidencia), Aceptar y Descartar; o "Reunión fuera de tu
    rutina" con "Usar como evidencia de…". La evidencia siempre es la liga de la nota.
    Aceptarla no marca la instancia hecha.
  - Tarjeta por compromiso: acción, rol, persona según la nota, persona registrada
    (opcional, se liga al aceptar), vence, métrica, proyecto y cliente (solo de la
    cartera del CSA), "Ligar a la rutina" (instancias de la semana o "Compromiso suelto"),
    detalle. Lo que Claude marcó en el detalle ("Rol supuesto", "Fecha sugerida", "fuera
    de la cartera") se resalta. Insignia "Editada" con "Ver lo que propuso Claude".
  - Persona sugerida: si `responsable_nombre` coincide con una sola persona registrada
    (sin mayúsculas ni acentos, con el nombre antes del paréntesis), queda preseleccionada
    para `p_responsable_id` y la tarjeta lo dice. El CSA puede cambiarla. Las personas
    "[PRUEBA] …" solo cuentan para el CSA de prueba.
  - "Aceptar todo": evidencia y luego cada compromiso, en orden; se detiene en el primer
    error y dice dónde.
  - Resueltas: aceptadas (con "Ver compromiso", que abre la actividad en Compromisos) y
    descartadas con su motivo.
  - Director: selector de CSA, todo en solo lectura, y la tabla "Revisiones" con la
    última corrida de cada CSA (sin `PRUEBA` por omisión).
- **Rutina, por esta pantalla:** una fila pendiente con evidencia muestra la liga en la
  columna Evidencia, y el formulario de cierre arranca con ella.
- **v2 (2 dic, migración `20261202020000_consolas_propuestas_v4`, reglas de Sebastián):**
  - Una propuesta de actividad solo trae `titulo` seguro; `responsable_rol`, `vence` y
    `metrica_exito` pueden venir vacíos (Claude ya no inventa fechas ni métricas). La
    tarjeta marca "Falta" en cada uno y deshabilita "Aceptar" con "Completa responsable,
    fecha y métrica para aceptar". "Guardar cambios" sigue disponible. "Aceptar todo" se
    detiene en la primera tarjeta incompleta y la nombra.
  - `flags` ("Notas de Claude"), bajo la acción, solo lectura (no cambian al editar):
    neutras en gris ("Fecha inferida", "Métrica propuesta por Claude", "Rol supuesto",
    "Interno Revo", "Depende de: …"); de atención con contorno marino ("Dueño por
    definir", "Posible duplicado de: …", "Cliente sugerido: …", "Proyecto fuera de
    cartera: …"); "Escala al director: …" como los escalamientos (nota marino fuerte).
    Nunca naranja. También resaltan su campo (rol, fecha, métrica, proyecto).
  - "Dueño por definir" (o rol vacío): junto al rol se muestran los nombres de la nota
    para elegir un rol y, si se quiere, una persona.
  - `cita`: debajo del detalle, como cita, con "Abrir nota". Al aceptar, la base la
    copia al `detalle` de la actividad ("Cita de la nota: «…»").
  - `detalle` con etiquetas ("Contexto:", "Qué incluye:", "Entregable:", "Depende de:")
    se muestra como lista corta; sin etiquetas, como texto. Se edita como texto ("Editar
    detalle").
  - Si los compromisos de una nota traen "Interno Revo", la nota dice "Junta interna de
    Revo" (en el encabezado y en vez de "Reunión fuera de tu rutina"); se aceptan como
    compromisos sueltos.
  - Compromisos: el detalle de la actividad se muestra igual, con "Cita de la nota" como
    cita.
- **Acordado en vivo (3 dic, migraciones `20261204020000_consolas_propuestas_sin_nota` y
  `20261204030000_consolas_vincular_nota`):**
  - Sin nota todavía: un grupo por `contexto` + `reunion_fecha` con el encabezado
    "Acordado en conversación", el chip neutro "Sin nota de reunión" y debajo "{contexto} ·
    {fecha}". No lleva "Abrir nota", ni cita, ni fila de evidencia.
  - Con la nota vinculada: sus propuestas pasan al grupo de esa nota, como cualquier otra
    (título, "Abrir nota" y la evidencia que creó el vínculo). Cada tarjeta dictada en vivo
    lleva el chip "Acordado en vivo" con el `contexto` como tooltip.
  - Notas y conversaciones van juntas por fecha, la más reciente primero.
  - Todo lo demás igual: "Falta", Notas de Claude, "Guardar cambios", "Aceptar"
    (responsable, fecha y métrica), "Descartar" con motivo, "Aceptar todo".
  - Resueltas: la columna Nota dice "Acordado en conversación" (con el contexto en el
    tooltip) cuando no hay liga.
  - Detalle (aquí y en Compromisos): bloques separados por línea vacía; "Hora",
    "Responsable propuesto", "Fuente" y "Nota de la reunión" se leen como etiquetas. En
    "Fuente" y "Nota de la reunión", "{título} — {url}" sale como liga con el título de la
    nota; la Fuente de lo dictado sin nota es texto. Cualquier otra liga http/https del
    detalle se muestra tal cual. Todas abren en pestaña nueva. La línea vacía cierra el
    campo, y una línea con una etiqueta desconocida ("Lugar: …") no se pega al campo
    anterior: se muestra como texto.

**2. Compromisos y actividades (mockup 03) · fase 2, construida**

- **Lee:**
  - `actividades` abiertas del CSA (pendiente, en proceso), con la persona responsable
    (`responsables`: nombre, tipo, organización) y el proyecto de la instancia de rutina
    de la que salió. Se filtran en pantalla.
  - Las cerradas (cumplida, no cumplida) solo si el filtro Estado las pide, a la base, con
    los mismos filtros, de 25 en 25, de la más reciente a la más vieja.
  - El conteo de cumplidas con Rol, Persona y Proyecto (tarjeta Cumplidos).
  - Una consulta ligera (`proyecto_id, proyecto_nombre, responsable_id` y el nombre de la
    persona) para las opciones de Persona y Proyecto: solo valores que existen en sus
    actividades.
  - `responsables` activos: id, nombre, tipo, organización y puesto. Nunca correo ni
    teléfono.
  - La cartera del CSA: clientes y proyectos de su rutina de la semana en curso.
- **Escribe** (solo el CSA dueño):
  - `actividades.insert` (`origen = 'manual'`) con el formulario compartido: acción, rol
    del responsable, persona (opcional), fecha, métrica de éxito, proyecto (opcional, de
    los suyos) y detalle (opcional). Si la nueva no entra en los filtros, se avisa.
  - `actividades.update` de estado (pendiente, en proceso, cumplida, no cumplida), fecha,
    rol y persona responsable, cliente / proyecto, liga de evidencia y detalle. Solo
    manda lo que cambió. La acción y la métrica no se editan.
  - Cliente / proyecto: lista agrupada por cliente ("<Cliente> — todo el cliente" y sus
    proyectos) más "Sin cliente ni proyecto", de la cartera, nunca texto libre. Escribe
    `cliente_nombre`, `proyecto_id` y `proyecto_nombre` siempre juntos. Si la actividad
    salió de una instancia con proyecto, queda fija ("Viene de la rutina de …"). Si tiene
    un proyecto fuera de la cartera (datos viejos), aparece como "(fuera de tu cartera)"
    y se conserva al guardar otros campos.
  - `responsables.insert` cuando la persona es nueva (nombre, tipo, organización,
    puesto).
  - **Sin cancelar** hasta que exista la columna del motivo (decisión 8). Una actividad
    cancelada desde otro lado se ve, pero no se edita.
- **CSA `PRUEBA`:**
  - Los títulos y los nombres de personas nuevas se guardan con "[PRUEBA]".
  - Ve los clientes y proyectos de su propia rutina de prueba.
  - Las personas "[PRUEBA] …" no aparecen en las listas de los CSAs reales.
- **En pantalla:**
  - Tarjetas: Abiertos (pendiente, en proceso), Vencidos (abiertos con `vence` antes de
    hoy, fecha de México) y Cumplidos. Respetan Rol, Persona y Proyecto, no Estado ni
    "Solo vencidos". Clic = atajo: Abiertos → Pendiente + En proceso; Vencidos → lo mismo
    más "Solo vencidos"; Cumplidos → Cumplida.
  - Filtros, combinados con Y y guardados en la URL (`estado`, `rol`, `persona`,
    `proyecto`, `vencidos`) para compartir o reabrir la vista:
    - Estado (multiselección): Pendiente, En proceso, Cumplida, No cumplida. Por omisión
      Pendiente + En proceso; ninguno marcado = los cuatro. "Cancelada" no se ofrece.
    - Rol del responsable: Todos y los 8 roles.
    - Persona responsable: Todas, las personas de sus actividades (nombre —
      organización) y "Sin persona asignada".
    - Proyecto: Todos, los proyectos de sus actividades y "Sin proyecto" (los compromisos
      sueltos de Propuestas, p. ej. Tao).
    - "Solo vencidos": `vence` antes de hoy.
    - "Limpiar filtros" cuando algo difiere de lo de por omisión. Sin resultados:
      "Ningún compromiso con estos filtros."
  - Tabla: acción y su origen; cliente · proyecto (o solo el cliente, o "—");
    responsable; vence con "hace N días" / "en N días" (las vencidas en negritas, sin
    rojo); métrica; estado. Un panel por fila para ver y actualizar.
  - Director: selector de CSA (sin `PRUEBA` por omisión), los mismos filtros con las
    actividades de ese CSA, y todo en solo lectura.
- **Después:** una lista "Origen" si vuelven a hacer falta las vistas por origen;
  "Verificados solos" y el veredicto contra el dato de ventas; el copiloto.

**3. Captura del semáforo semanal (sin mockup) · fase 3**

- **Para qué:** `semaforo_semanal` se captura a mano. Sin esta pantalla no hay rachas, ni
  "En observación", ni base para el portafolio.
- **Lee:**
  - `semaforo_reglas` del ámbito `semanal_funnel` (>90 / 70–90 / <70).
  - Los proyectos del CSA en la semana: los `proyecto_id` de sus filas de
    `rutina_instancias`.
  - Lo ya capturado en `semaforo_semanal` para esa semana.
- **Escribe:** `semaforo_semanal.insert` y `update`: `semana`, `proyecto_id`,
  `proyecto_nombre`, `cliente_nombre`, `csa_nombre`, `metrica`, `color`,
  `pct_cumplimiento`, `valor_real`, `valor_plan`, `fuente = 'manual'`, `notas` y
  `capturado_por`.
- **En pantalla:**
  - Una tabla de proyecto × métrica (venta, absorción, leads, visitas, apartados,
    contactabilidad).
  - Si se captura el %, la pantalla sugiere el color con `semaforo_reglas`; la persona lo
    confirma.
  - Error esperado: `un_color_por_semana` (recarga y deja editar la fila existente).
- **Por definir:** quién captura, qué semana y qué métricas son obligatorias
  (pregunta 4).

**4. Portafolio (mockup 01) · fase 3**

- **Lee:**
  - `asignacion_csa_cliente` (los clientes del CSA).
  - `semaforo_semanal` (última semana por proyecto).
  - `escalamientos` vivos y `actividades` vencidas.
  - `rutina_instancias` de la semana, para las juntas.
- **Escribe:** nada.
- **En pantalla:** ordena con las tres reglas de priorización del mockup: rojo en venta 2+
  semanas, junta comprometida y compromiso vencido.

**5. Expediente del cliente (mockup 02) · fase 3**

- **Ruta:** `csa/cliente/:desarrolladorId`, con el id de `Desarrolladores`.
- **Lee:** `expedientes`; `asignacion_csa_cliente` (servicio, director, cadencia de junta
  y renovación); `bitacora`, solo cuando se pide y paginada.
- **Escribe:** `expedientes.update` (estado actual, salud, prioridades —máximo 3— y
  riesgos) y `bitacora.insert` (decisiones y minutas).
- **Pendiente:** de dónde salen los "supuestos vigentes" (pregunta 7).

**6. Plantillas (mockup 05) · fase 4**

- **Lee:** `rutina_catalogo` (rol csa) y `checklist_plantillas` con el conteo de
  `checklist_actividades`.
- **Importar Excel (director):**
  - Crea la plantilla con `checklist_plantillas.insert` más
    `checklist_actividades.insert`.
  - El Excel trae las columnas A–F: Actividad, Bloque, Rol, Cuándo, Entregable y Notas.
  - Se lee en el navegador con SheetJS, que la app ya carga (`XlsLibService`).
  - Antes de guardar se muestra una vista previa con advertencias.
- **Aplicar plantilla a un proyecto (staff):** un solo `actividades.insert` con todas las
  filas (`origen = 'checklist'`, `checklist_actividad_id`, `proyecto_id` y `vence`
  calculado). Una sola petición es una sola transacción. Antes avisa si esa plantilla ya
  se aplicó a ese proyecto.

**7. Estadísticas (mockup 06), solo director · construida el 3 dic**

- **Lee:** solo `rpc('consolas_estadisticas', { p_semana })`: una fila por CSA y semana,
  de las 4 semanas que terminan en `p_semana` (sin semana: la en curso). Los conteos
  los hace la base. Errores `P0001` con hint `sin_acceso` o `semana`: se muestra el
  mensaje de la base.
- **Escribe:** nada.
- **En pantalla:**
  - Título "Estadísticas" y el subtítulo de la vista del director. Sin botón del
    copiloto ni tarjeta "Proyectos en rojo".
  - Chips de semana (S46 S47 S48 S49): las 4 de la primera carga, fijas, sin las semanas
    en que ninguna fila tiene rutina. Elegir una pide sus 4 semanas. En la semana en
    curso: "Semana en curso · cifras parciales" y colores neutros.
  - Tarjetas (sin `es_prueba`): Rutina a tiempo · empresa (Σ hechas / Σ (total −
    saltadas)), Compromisos a tiempo (Σ a tiempo / Σ vencen), Instancias saltadas
    (neutra). Sin base: "—".
  - Tabla por CSA: CSA (liga a Compromisos con `?csa=`), Proyectos, Rutina de la semana
    (barra + "hechas/(total − saltadas)", "· n saltadas", tooltip "9 hechas · 1
    pendiente · 0 saltadas"), Compromisos a tiempo (barra + %, tooltip "7 de 9 a
    tiempo", "—" sin base), Vencidos sin gestión (hoy), 4 semanas (barras por semana,
    hueco si no hubo rutina, la en curso neutra, tooltip "S48 · 3/3 · 100%").
  - Borde izquierdo de la fila: el peor color de rutina y compromisos; neutro en la
    semana en curso o si los dos son "—".
  - Encabezados con las definiciones de la base como tooltip.
  - PRUEBA al final, apagada, "PRUEBA · cuenta de prueba"; nunca en las tarjetas.

**7b. Configuración de la rutina, solo director · construida el 3 dic (catálogo con altas y retiros el mismo día)**

- **Lee:** `rpc('consolas_config_plan', { p_usuario_id, p_semana })` para las 4 semanas
  de la vista previa, `rpc('consolas_config_cartera', { p_usuario_id })`, `rutina_config`
  del CSA (historial y precarga del diálogo), `rutina_catalogo` con `rol = 'csa'` (activas
  y retiradas; nunca las eliminadas), `rutina_catalogo_cambios` (historial del catálogo,
  con el nombre de la instancia), `rutina_catalogo_csas` con `activo = true` (para qué CSA
  es cada instancia) y `consola_usuarios` (CSAs y nombres de quien cambió).
- **Escribe:** `rpc('consolas_config_guardar', …)`: las reglas de un elemento para un
  cliente (o para el CSA en los elementos de cartera). `[]` vuelve al estándar. Nunca
  escribe `rutina_config` ni `proyecto_ids` / `config_id` de `rutina_instancias`. El
  catálogo, solo con `consolas_catalogo_agregar` (con `p_usuario_ids`; sin él = todos) /
  `_alcance` / `_retirar` / `_reactivar` / `_eliminar`; quitar o
  devolver a un CSA, con `consolas_config_quitar_de_csa` / `consolas_config_devolver_a_csa`.
- **En pantalla:**
  - Título "Configuración de la rutina" y el subtítulo con la semana desde la que aplican
    los cambios.
  - **Catálogo de la rutina · todos los CSA** (arriba, antes del selector de CSA; "Se
    genera cada lunes 6:00 am, una fila por instancia"): las activas en `orden`.
    - Columnas: Instancia (nombre y notas), Cadencia ("Semanal · mar–jue", "L–V",
      "Mensual · semana 1", "Según contrato", "Por evento"), Unidad (Portafolio, Cliente,
      Proyecto), La genera ("El sistema, cada lunes", "Una fila por semana, casillas L–V",
      "El sistema, al abrir el mes", "Según la cadencia del contrato", "El CSA, cuando
      ocurre"), Para ("Todos"; los nombres de sus CSA; con más de 3, "Gina, Enrique y 2
      más" y la lista completa en el tooltip), Estado ("Activa", o "Desde S50" si
      `vigente_desde` es posterior a la semana en curso), "Cambiar CSA…" y "Retirar".
    - "Cambiar CSA…" (11 dic): "Para quién" precargado con la asignación de hoy, motivo
      obligatorio; no deja guardar la misma asignación. Después: "Desde {semana} se genera
      para {todos los CSA | nombres}."
    - "Retirar" (motivo obligatorio): "Deja de generarse para {todos los CSA | nombres}
      desde … Las filas de esta semana y el histórico se quedan." Después: "Esta semana
      quedan N filas pendientes; cada CSA las cierra o las salta."
    - "Retiradas (n)", plegada y en gris, con quién, cuándo, desde qué semana y por qué, para
      quién, "Reactivar" (motivo obligatorio; "Vuelve desde …") y "Eliminar" (11 dic; motivo
      obligatorio; "Desaparece de la Configuración y no se puede reactivar. Su historial
      (las filas de rutina de semanas pasadas) se queda."; después "Eliminada. Quedan N
      filas de semanas pasadas en el historial."). "Eliminar" no existe en las activas.
    - "+ Agregar instancia": nombre (3–80, sin repetir una activa), unidad (Por CSA, Por
      cliente, Por proyecto), cadencia ("Según contrato" solo por cliente; no hay "cada 2
      semanas"), día sugerido, notas ("Qué cuenta como evidencia"), "Requiere evidencia"
      (prendido), posición ("Al final" o "Después de …"), "Para quién" ("Todos los CSA" por
      omisión, o "Solo algunos CSA" con los CSA activos, PRUEBA al final, y al menos uno) y
      motivo obligatorio; al pie "Se genera para {todos los CSA | Gina, Enrique} desde …".
    - "Historial del catálogo" plegable, lo más nuevo primero: fecha, instancia, acción
      (Alta, Retiro, Reactivación, Cambio de CSA, Eliminación), motivo, desde y quién. Los
      cambios de una eliminada siguen ahí con su nombre.
  - **Rutina por CSA:** selector de CSA (activos, PRUEBA al final; `?csa=` en la URL) y
    chips "Vista previa de": la próxima semana (por omisión) y las 3 siguientes, con "S50
    · 32 filas" (filas que se generan).
  - Tabla "Rutina de {CSA} · semana": una fila por instancia activa que le toca al CSA, en
    `orden` (una que es solo para algunos CSA sale solo a los suyos).
    - Columnas: Instancia (nombre, chip "Solo para algunos CSA" con los nombres en el
      tooltip, y notas), Cadencia, Clientes ("Toda la cartera" en
      portafolio; los clientes del CSA en las demás; "—" en las por evento) y "Editar".
    - Bajo los clientes, una línea chica: "Ajustada en N clientes", "1 de 3 no se generan
      en S51", "Quitada a {CSA}" o "La crea el CSA cuando ocurre". Las quitadas y las
      por evento, en gris.
    - "Editar" abre debajo de la fila lo que el sistema le genera al CSA esa semana;
      "Cerrar" lo pliega. Se pueden abrir varias. Al pie, "Quitar de este CSA" (no en las
      por evento; motivo obligatorio; "Desde … no se le genera a {CSA}.").
    - Quitada (`quitada_del_csa`, o en cartera la regla "No se genera"): aviso "Quitada a
      {CSA} desde … · motivo · quién" con "Volver a agregar" (motivo opcional); el tooltip
      dice que sus reglas por cliente se quedan. Mientras tanto, selects y "Ajustar
      reuniones" apagados.
    - Por CSA y por cliente: una línea con el select de cadencia y el chip de origen.
      "Estándar" guarda `[]`; lo demás `[{ cadencia }]`. Antes de guardar, una
      confirmación con "Motivo" opcional (máx. 300).
    - Por proyecto: un bloque por cliente con sus reuniones (nombre, proyectos, cadencia,
      origen) y el botón "Ajustar reuniones".
    - Chip de origen: "Estándar" o "Ajustado por … · fecha", con el motivo en el tooltip.
    - Filas que esa semana no se generan: apagadas, con el motivo ("No se genera", "Cada
      2 semanas: no toca en S51", "Mensual: solo la primera semana del mes", "Según
      contrato (…): no se genera").
  - Diálogo "Ajustar reuniones" (elemento · cliente · CSA), precargado con las reglas
    vigentes de `rutina_config`: "Una reunión por proyecto (estándar)", "Una sola reunión
    para todo el cliente" (incluye proyectos futuros) o "Personalizada" (armador de
    reuniones con proyectos, nombre opcional con el automático de placeholder, cadencia,
    "+ Agregar reunión", la caja "Sin reunión" y "Siguen con su reunión propia").
    "Aplicar también a" guarda lo mismo en los otros elementos por proyecto (solo los
    activos del catálogo), una llamada por elemento, y reporta cada resultado. Si algo falla, el diálogo se queda abierto
    con el mensaje de la base.
  - Al guardar: aviso "Guardado. Aplica desde 2026-S50." y se recarga el plan.
  - "Historial de cambios" plegable: elemento, cliente, reunión, cadencia, desde, quién y
    cuándo; las reemplazadas con "Reemplazada por … · fecha · motivo".

### Consola del Director (solo lo que no depende del estándar del director)

**8. Portafolio hoy · fase 5**

- **Lee:** `semaforo_semanal` (última semana capturada por proyecto), `escalamientos`
  vivos, `actividades` vencidas y el cumplimiento de la rutina de los CSAs en la semana
  anterior.
- **Escribe:** nada.
- **En pantalla:** "En observación" (rachas rojas que aún no cruzan el umbral, con
  `reglas_escalamiento`) y filtro por CSA.

**9. Escalamientos · fase 5**

- **Lee:** escalamientos abiertos, en sesión y resueltos recientes, más los proyectos en
  observación.
- **Escribe:**
  - Agendar en sesión: `estatus = 'en_sesion'`. Mientras no exista la rutina del
    director, se agenda sin `instancia_id` (la columna acepta nulos).
  - Resolver o descartar con `resolucion`. Errores esperados: `cierre_con_explicacion`
    ("Escribe la resolución.") y hint `escalamiento`.
  - Escalamiento manual (`tipo = 'manual'`) y la actividad que sale de él
    (`actividad_id`).
- **Aclaración:** la detección automática no está en la app.

**10. Actividades · fase 5**

- Es la pantalla 2 sin filtro de CSA.

### Usuarios (11), solo director · fase 6

- **Lee:** `consola_usuarios` (el director ve todas las filas).
- **Escribe:** nada. Las altas, bajas y cambios los hace Axel (decisión 10).

---

## 5. Migraciones que podrían hacer falta

La fase 0 no necesita ninguna. Las de abajo van como archivos en `supabase/migrations/`
(carpeta nueva en la raíz del repo), no se corren desde aquí, y cada una sigue las tres
reglas del LEEME de seguridad: RLS y políticas en la misma migración, vistas con
`security_invoker` y `revoke execute` a `public` y `anon` en cada función.

| Posible migración | Para qué | Cuándo |
|---|---|---|
| Columna para el motivo de cancelación en `actividades` | Cancelar con motivo | Antes de agregar "Cancelar" (decisión 8) |
| `security_invoker` en las vistas `v_*` | Que las vistas respeten RLS | Si las pantallas 7 u 8 las usan (pregunta 8) |
| `consola_importar_plantilla(...)` (opcional) | Importar el Excel en una sola transacción | Fase 4 |
| Políticas de Storage del bucket `evidencias` | Evidencia por archivo | Después de v1 |
| `consola_alta_usuario(...)` con `security definer`, solo director | Altas desde la app | Después de v1 |

---

## 6. Fases y pruebas

| Fase | Qué entra | Listo cuando | Estado |
|---|---|---|---|
| 0. Base | Ruta perezosa, shell, guards, sesión, capa de datos, traductor de errores, semanas, estilos, menú y sin-acceso | El CSA `PRUEBA` entra y ve su perfil y la semana de la base; un @revore.mx sin fila cae en "sin acceso"; `ng build` pasa | Aprobada (26 nov) |
| 1. Rutina | Pantalla 1, con evidencia por URL | Con `PRUEBA`: marcar hecha, saltar y rutina diaria funcionan, y el candado de la base se ve bien (pasos abajo) | Aprobada (26 nov); ajustes (reabrir, proyecto opcional, persona) en revisión |
| 2. Compromisos | Pantalla 2 y responsables, sin cancelar | Con `PRUEBA`: se crea y se cierra una actividad "[PRUEBA] …" con los 4 elementos | Construida, en revisión |
| 2b. Propuestas | Panel "Propuestas de Claude" | Los 7 pasos de las instrucciones del 2 dic pasan con `PRUEBA` | Construida, en revisión |
| 3. Semáforo, portafolio y expediente | Pantallas 3, 4 y 5 | Se captura un semáforo de `PRUEBA` y los datos coinciden con la base | — |
| 4. Plantillas y estadísticas | Pantallas 6 y 7 | Se importa un checklist y se aplica a un proyecto de `PRUEBA` | — |
| 5. Director | Pantallas 8, 9 y 10 | Un escalamiento manual de `PRUEBA` se agenda y se resuelve | — |
| 6. Usuarios | Pantalla 11 | La lista coincide con `consola_usuarios` | — |

**Pruebas en producción (decisión 16):**

- Toda escritura de prueba se hace con la cuenta del CSA `PRUEBA`. Nunca se crean ni se
  modifican filas de los CSAs reales.
- Las actividades de prueba empiezan con "[PRUEBA]".
- Con una cuenta de director solo se prueban lecturas sobre los CSAs reales.
- Casos de cada fase: editar una semana pasada (sellado), marcar hecha sin evidencia y
  sin actividad (candado), cerrar un escalamiento sin resolución, un CSA que intenta
  entrar a pantallas del director.
- Cuentas para la fase 0: `PRUEBA`, un director, un @revore.mx sin fila y alguien que
  entró con correo y contraseña (debe ver "entra con Google").
- El director, las vistas y las estadísticas excluyen a `PRUEBA` por omisión.

**Pasos de prueba de la fase 1** (cuenta axel@revore.mx como CSA `PRUEBA`, semana
`2026-S48`, sus 3 filas de cartera). Hacerlos en este orden: cada paso cierra filas que
ya no se reabren.

1. **Carga.** Entrar a Consolas. Se abre `csa/rutina` con "Semana 2026-S48 · 23–29 nov
   2026 · PRUEBA", el aviso PRUEBA y 3 filas "Portafolio" en Pendiente. KPI 0%, 0 de 3.
2. **Rutina diaria.** En la fila de la rutina diaria, marcar L, M, X y J (J aparece
   resaltado como hoy). La columna Evidencia dice "4 de 5 días". Recargar (F5): siguen
   marcadas. Desmarcar una y volver a marcarla. Al pasar el mouse sobre una casilla, el
   tooltip dice "Marcar …" o "Desmarcar …". Las casillas siguen activas aunque la fila
   esté Hecha.
3. **Validación del formulario.** Abrir "Apertura Semanal" y pulsar "Marcar hecha" sin
   liga: aviso "Agrega la liga…" y foco en la liga. Escribir `drive.google.com/x`: aviso
   "La liga debe empezar con https://". Ninguno de los dos llega a la base.
4. **Candado de la base.** Con la liga `https://example.com/reporte-prueba` y sin
   actividades derivadas, pulsar "Marcar hecha". Esperado: la base rechaza, aviso
   "Falta la actividad derivada" (detalle técnico con `P0001`), se abre el formulario de
   la actividad y la fila sigue Pendiente. **Si la fila queda Hecha, parar: el trigger
   no se comporta como dice el contrato.**
5. **Actividad derivada.** Acción "Llamar al gerente", responsable Gerente, vence
   2026-11-27, métrica "Llamada hecha". Guardar. Aparece como "[PRUEBA] Llamar al
   gerente", la columna Evidencia dice "1 actividad derivada" y el aviso del candado se
   quita.
6. **Hecha con evidencia.** Pulsar "Marcar hecha" otra vez. La fila queda Hecha con
   "Evidencia · 1 actividad"; el panel muestra la liga y la hora. KPI 67%, 2 de 3 (la
   rutina diaria ya cuenta como hecha).
7. **Sin hallazgos.** Abrir "Sesión con el director", elegir "Sin hallazgos esta semana"
   y pulsar "Marcar hecha" sin justificación: aviso y foco en la justificación. Escribir
   "Prueba: semana sin hallazgos" y marcar. Queda Hecha con "Sin hallazgos · 0
   actividades". KPI 100%, «sin hallazgos»: 1.
8. **Saltar (semana 2026-S49).** Con las 3 filas de S48 cerradas, se prueba la semana
   que entra: abrir una fila de S49, pulsar "Saltar" sin motivo (aviso "Escribe el
   motivo para saltarla."), escribir "Prueba de salto" y saltar. Queda Saltada; si es la
   rutina diaria, sus casillas quedan fijas.
9. **Semanas.** "‹ Anterior" (2026-S47): aviso "Semana sellada" y nada editable.
   "Siguiente ›" hasta 2026-S49: "Esta semana todavía no se genera…". "Semana en curso"
   regresa a S48.
10. **En la base (opcional).** En `rutina_instancias` de PRUEBA S48: estatus, liga,
    `sin_hallazgos`, justificación, motivo y `hecha_en`. En `actividades`: una fila
    "[PRUEBA] Llamar al gerente" con `origen = 'rutina'`, el `instancia_id` de la
    Apertura, `csa_nombre = 'PRUEBA'` y `creado_por = 'csa:PRUEBA'`.
11. **Director (opcional, con otra cuenta de director, solo lectura).** El selector de
    CSA no muestra a PRUEBA; con "Incluir el CSA de prueba" sí. Al elegirlo: "Estás
    viendo la rutina de PRUEBA" y nada editable.
12. **Sellado de la base (la semana que entra, opcional).** Dejar una fila de PRUEBA de
    S49 pendiente, con la pestaña abierta, y después del lunes 6:00 hacer clic en una
    casilla o cerrar: aviso "Semana sellada" y la pantalla pasa a solo lectura.

**Pasos de prueba de los ajustes de la fase 1 y de la fase 2** (cuenta axel@revore.mx
como CSA `PRUEBA`, semana `2026-S48`). Todo lo que se crea lleva "[PRUEBA]".

*Rutina (ajustes):*

1. **Reabrir.** Abrir una fila Hecha (por ejemplo "Apertura Semanal") y pulsar "Reabrir".
   Sale el diálogo "¿Reabrir esta instancia?". Pulsar "Cancelar": no cambia nada. Volver a
   pulsar "Reabrir" → "Sí, reabrir": la fila queda Pendiente, el KPI baja y el formulario
   arranca con la liga que tenía. Pulsar "Marcar hecha": vuelve a Hecha (ya tiene su
   actividad derivada).
2. **Dónde no aparece "Reabrir".** En una fila Saltada, y en cualquier fila de 2026-S47.
3. **Texto de la rutina diaria.** Abrirla: el panel dice que se cierra como cualquier
   instancia y que, si se sella pendiente, cuenta como no hecha.
4. **Derivada con persona.** En una fila, "Agregar actividad derivada":
   - El selector de proyecto solo tiene "Ninguno" y la nota "El CSA de prueba no tiene
     proyectos".
   - En "Persona responsable" elegir "+ Nueva persona…": nombre "Gerente de prueba", lado
     Cliente, organización "Prueba SA" → "Agregar persona". Queda elegida como
     "[PRUEBA] Gerente de prueba — Prueba SA".
   - Acción "Enviar minuta", rol Gerente, vence 2026-11-28, métrica "Minuta enviada" →
     Guardar. En la lista: "[PRUEBA] Enviar minuta", "[PRUEBA] Gerente de prueba
     (Gerente)".

*Compromisos:*

5. **Carga.** La pestaña "Compromisos" aparece antes de "Rutina". La lista muestra las
   actividades abiertas de PRUEBA (las de la rutina dicen "de la rutina") y los KPIs
   Abiertos, Vencidos y Esperan conversación.
6. **Alta manual con validación.** "+ Actividad manual" → "Crear actividad" vacío: aviso
   "Escribe la acción concreta.". Luego: acción "Revisar tablero", rol CSA, vence
   2026-11-25 (ayer), persona "[PRUEBA] Gerente de prueba", métrica "Tablero revisado",
   proyecto Ninguno, detalle "Prueba fase 2" → "Crear actividad". Aparece "[PRUEBA]
   Revisar tablero" · manual, vence "mié 25 · ayer" en negritas; Vencidos y Esperan
   conversación suben 1; su panel se abre.
7. **Filtros.** "Vencidos y por vencer": la vencida y las que vencen en 7 días.
   "Verificables por dato" y "De checklist": "Ningún compromiso abierto cumple este
   filtro.". "Cualitativos": todas.
8. **Editar.** En "[PRUEBA] Revisar tablero": Estado "En proceso", Vence 2026-11-30 →
   "Guardar cambios". Dice "Guardado.", la etiqueta pasa a "En proceso", vence "en 4
   días" y Vencidos baja 1.
9. **Validaciones de edición.** Liga "x" → "La liga debe empezar con https://.". Sin
   tocar nada → "Sin cambios". El estado no ofrece "Cancelada".
10. **Cerrar.** Estado "Cumplida", liga `https://example.com/tablero` → Guardar. Sale de
    la lista; en "Cerrados" aparece como Cumplida.
11. **No cumplida.** En "[PRUEBA] Llamar al gerente" (de la fase 1): Estado "No
    cumplida", detalle "Prueba: no se logró" → Guardar. Pasa a "Cerrados".
12. **Volver a abrir (opcional).** En "Cerrados", abrir la cumplida, Estado "Pendiente" →
    Guardar: regresa a la lista de abiertas.
13. **En la base (opcional).** `actividades` de PRUEBA: títulos con "[PRUEBA]",
    `origen` manual o rutina, `creado_por = 'csa:PRUEBA'`, `responsable_id` puesto.
    `responsables`: "[PRUEBA] Gerente de prueba", tipo cliente, sin correo ni teléfono.
14. **Director (opcional, otra cuenta).** Compromisos con selector de CSA sin PRUEBA; con
    "Incluir el CSA de prueba" se ven los de PRUEBA, sin "+ Actividad manual" ni
    formularios.

**Pasos de prueba del panel "Propuestas"** (cuenta axel@revore.mx como CSA `PRUEBA`).
Antes, en claude.ai con el conector Revore_supabase: proponer una evidencia para
"Apertura Semanal" y dos actividades con una nota falsa (`documento_id`
"prueba-panel-1", `documento_url` "https://example.com/nota-prueba-1"). Ya existe una
pendiente: "Revisar tablero de prueba".

1. **Editar.** Cambiar acción y fecha de una actividad → "Guardar cambios". Aparece
   "Editada"; "Ver lo que propuso Claude" muestra lo original.
2. **Compromiso suelto.** "Ligar a la rutina" = "Compromiso suelto (sin rutina)" →
   Guardar → Aceptar. Aparece en Compromisos sin rutina ("manual"/"de junta"); en
   Resueltas, "Ver compromiso" lo abre.
3. **Ligada a la rutina.** Otra actividad a "Apertura Semanal" → Aceptar. En Rutina,
   Apertura Semanal muestra 1 actividad derivada más.
4. **Mover la evidencia.** En la fila de evidencia, cambiar a "Sesión con el director" →
   Aceptar. En Rutina, esa fila muestra "Evidencia" (la liga de la nota) y sigue
   Pendiente; al abrirla, la liga ya está en el formulario.
5. **Usar como evidencia.** En una nota sin evidencia, "Usar como evidencia de…" → elegir
   instancia → Usar. Aparece la fila "Evidencia de …" pendiente.
6. **Descartar.** Sin motivo → aviso "Escribe el motivo del descarte."; con motivo → pasa a
   Resueltas como Descartada, con su motivo.
7. **Resuelta no se edita.** En Resueltas no hay controles de edición (y la base también
   lo rechaza).
8. **Contador y "Aceptar todo" (opcional).** La pestaña muestra el número de pendientes y
   baja al aceptar o descartar. "Aceptar todo" en una nota con una tarjeta sin métrica se
   detiene ahí y lo dice.

**Pasos de prueba de filtros, cliente/proyecto y reabrir saltadas (2 dic)** (cuenta
`PRUEBA`):

1. Las tarjetas dicen Abiertos · Vencidos · Cumplidos; "Esperan conversación" ya no está.
2. Por omisión, Estado = Pendiente + En proceso (la lista ofrece exactamente los cuatro
   estados). Clic en "Vencidos": se marca "Solo vencidos" y quedan solo las vencidas.
3. Rol = Agencia: la lista y las tres tarjetas se reducen a compromisos de agencia.
4. Persona = "[PRUEBA] Gerente de prueba": solo los de esa persona.
5. Proyecto = "Sin proyecto": aparecen los compromisos sueltos aceptados en Propuestas.
6. Estado = solo Cumplida: cerrados, de 25 en 25 ("Cargar más cerrados").
7. Rutina: saltar una fila con motivo, "Reabrir" → confirmar → queda Pendiente con el
   motivo precargado; cambiarlo y volver a saltar. En S48 no aparece "Reabrir".
8. Combinar dos filtros, copiar la URL y abrirla en otra pestaña: la misma vista.
   "Limpiar filtros" regresa todo.
9. Propuestas: al revisar una propuesta cuyo `responsable_nombre` coincide con una persona
   registrada, esa persona viene preseleccionada ("Sugerida por el nombre en la nota").
10. Las filas de Compromisos muestran "Cliente · Proyecto", solo el cliente, o "—".
11. Un compromiso suelto: "Cliente / proyecto" = "INFORMACION GENERAL" (grupo Grupo San
    Carlos) → Guardar: la fila lo muestra y el filtro Proyecto lo encuentra. Luego
    "Grupo San Carlos — todo el cliente" y después "Sin cliente ni proyecto": la fila sigue.
12. Rutina: actividad derivada en "Junta con la agencia · INFORMACION GENERAL"; abrirla en
    Compromisos: "Cliente / proyecto" fijo con "Viene de la rutina de INFORMACION GENERAL".

**Pasos de prueba de Propuestas v2 (2 dic)** (cuenta `PRUEBA`). Antes, en claude.ai con
el conector Revore_supabase (después del despliegue del MCP v3): una propuesta sin fecha
ni métrica con "Fecha inferida"; otra con `responsable_rol` vacío, dos nombres en
`responsable_nombre` y "Dueño por definir"; otra con "Interno Revo" y una `cita`.

1. La tarjeta incompleta marca "Falta" en fecha y métrica, y "Aceptar" está deshabilitado
   con "Completa responsable, fecha y métrica para aceptar".
2. Llenar fecha y métrica y guardar: "Aceptar" se habilita. Aceptar: el compromiso aparece
   en Compromisos con la cita en su detalle.
3. "Dueño por definir": los nombres aparecen junto al rol vacío; elegir un rol y aceptar.
4. Nota "Interno Revo": dice "Junta interna de Revo"; aceptarla como compromiso suelto.
5. "Aceptar todo" en una nota con una tarjeta incompleta se detiene ahí y la nombra.
6. Las notas de Claude siguen ahí después de editar campos.

**Pasos de prueba de Estadísticas (3 dic)** (Axel = director; Valentina = CSA `PRUEBA`):

1. Director: la pestaña "Estadísticas" aparece (después de Rutina). Valentina: no hay
   pestaña, y la función desde su sesión responde "Solo los directores ven las
   estadísticas.".
2. Abre en la semana en curso con "Semana en curso · cifras parciales" y colores neutros.
   Hasta 4 chips; las semanas sin rutina no aparecen.
3. Elegir la semana pasada: aparecen los colores y los bordes de fila; las barras de
   "4 semanas" terminan en esa semana.
4. Un CSA y una semana contra la pestaña Rutina: "hechas/(total − saltadas)" coincide.
5. Valentina marca hecha una instancia de PRUEBA: al recargar solo cambia la fila de
   PRUEBA; las tarjetas no.
6. Valentina marca `cumplida` un compromiso de PRUEBA que vence hoy: cuenta "a tiempo" en
   la fila de PRUEBA. Al reabrirlo, sale de la cuenta.
7. No hay botón del copiloto ni tarjeta "Proyectos en rojo".

**Pasos de prueba de Configuración (3 dic)** (Axel = director; Valentina = CSA `PRUEBA`).
Las reglas solo producen filas el lunes a las 6:00: cualquier regla de prueba en un CSA real
se regresa al estándar el mismo día. Solo se quedan las pre-juntas que cargó Axel para
Enrique y Gina.

1. Director: la pestaña "Configuración" aparece después de Estadísticas. Valentina: no hay
   pestaña, y las funciones desde su sesión responden "Solo los directores configuran la
   rutina.".
2. Enrique, vista previa S50: Pre-junta · Gran Ciudad es una reunión "Gran Ciudad" con 4
   proyectos, "Ajustado por Axel (script)". Wrap y Junta con la agencia siguen con 4
   reuniones cada una.
3. Gina, S50: la pre-junta de Inverti muestra 3 reuniones ("TORRE MÉDICA ACUEDUCTO +
   XELOZIA", "ACORDIA", "MEDICA COUNTRY"); Nova Habita, 1.
4. Enrique · Wrap: "Una sola reunión para todo el cliente" con "Aplicar también a: Junta
   con la agencia". La vista previa muestra 1 reunión en cada uno. Después, los dos de
   vuelta a "Una reunión por proyecto (estándar)": 4 cada uno, y el historial muestra los
   dos cambios y su reemplazo.
5. Armador: un proyecto no se puede elegir en dos reuniones, y "Siguen con su reunión
   propia" lista los que no se usaron.
6. Gina · Delivery C-level · Inverti → "Cada 2 semanas": S50 sí, S51 apagada "no toca",
   S52 sí. Regresarla a "Estándar".
7. Pestaña Rutina (semana en curso): nada cambió.

**Pasos de prueba de altas y retiros del catálogo (3 dic)** (Axel = director; Valentina =
CSA `PRUEBA`). Solo con el CSA PRUEBA, y la instancia de prueba se retira el mismo día:
si sigue activa el lunes a las 6:00, se genera para todos los CSA. Se queda en
"Retiradas" como histórico (nada se borra).

1. "+ Agregar instancia": "PRUEBA · no usar", Por CSA, Semanal, motivo "prueba de
   catálogo". Sale al final del catálogo con estado "Desde S50". La vista previa S50 de
   PRUEBA la lista; la Rutina de esta semana no.
2. Nombre repetido ("Ya hay una instancia activa con ese nombre."), sin motivo ("Escribe
   el motivo.") y "Según contrato" con unidad distinta de Cliente (no aparece en el
   select; la validación dice que solo aplica por cliente): bloqueados.
3. "Retirar" en "PRUEBA · no usar" (motivo "fin de la prueba"): aviso con las filas
   pendientes de esta semana; pasa a "Retiradas (1)"; la vista previa S50 ya no la lista;
   el "Historial del catálogo" muestra Alta y Retiro.
4. PRUEBA · "Sesión con el director" → "Editar" → "Quitar de este CSA" (motivo): aviso
   "Quitada a PRUEBA desde 2026-S50 · …", selects apagados y S50 "No se genera". "Volver
   a agregar": regresa al estándar.
5. Valentina: no ve la pestaña ni acciones del catálogo; las funciones desde su sesión
   responden "Solo los directores configuran la rutina.".
6. Rutina, Compromisos y Estadísticas: las filas pasadas siguen igual.

**Pasos de prueba de "Para quién" y "Eliminar" (11 dic)** (Axel = director; Valentina = CSA
`PRUEBA`). Solo con el CSA PRUEBA, y lo de prueba se quita el mismo día: lo que siga activo el
lunes a las 6:00 se genera.

1. **Agregar solo para PRUEBA.** "+ Agregar instancia": "PRUEBA · solo para un CSA", Por CSA,
   Semanal, "Solo algunos CSA" = PRUEBA, motivo. El pie dice "Se genera para PRUEBA desde
   …". En el catálogo, "Para" = "PRUEBA" y el estado "Desde {próxima semana}". En "Rutina
   por CSA", la vista previa S51 de PRUEBA la lista, con el chip "Solo para algunos CSA"
   (tooltip "PRUEBA"); la de otro CSA no.
2. **"Cambiar CSA…" a "Todos los CSA"** (motivo): "Para" = "Todos" y el historial dice
   "Cambio de CSA". Regresarla a solo PRUEBA el mismo rato.
3. **Validación:** "Solo algunos CSA" sin nadie no se guarda ("Elige al menos un CSA."), ni
   al agregar ni en "Cambiar CSA…"; sin motivo, tampoco ("Escribe el motivo."). Guardar la
   misma asignación de hoy tampoco.
4. **Eliminar.** "Retirar" la instancia de prueba; en "Retiradas", "Eliminar" (motivo): sale
   del catálogo y de "Retiradas", con "Eliminada. Quedan N filas de semanas pasadas en el
   historial.". El historial del catálogo muestra Alta, Cambio de CSA (dos), Retiro y
   Eliminación, con su nombre.
5. Las filas activas no tienen "Eliminar".
6. **Valentina:** no ve la pestaña ni acciones del catálogo; las funciones desde su sesión
   responden "Solo los directores configuran la rutina.".

**Pasos de prueba de "Nueva mini-sesión" (11 dic)** (cuenta de Valentina, CSA `PRUEBA`;
Axel = director). Solo con el CSA PRUEBA; las actividades de prueba empiezan con "[PRUEBA]".

1. **Selector.** Rutina, semana en curso: "Nueva mini-sesión" junto a "Siguiente ›" (o el
   menú, si hay varias). En el diálogo, "Proyecto" muestra el grupo "Grupo San Carlos" con
   "INFORMACION GENERAL".
2. **Registrar Crisis.** Crisis, ese proyecto, "[PRUEBA] el gerente renunció". Aviso
   "Mini-sesión registrada en 2026-S50"; la fila aparece con el chip "Crisis" (atención),
   el texto debajo, y su panel abierto con "Qué la provocó" y "Qué pasó".
3. **Segunda del mismo proyecto.** Bandera roja, mismo proyecto: la fila nueva dice
   "… (2)" con el chip "Bandera roja".
4. **Cerrarlas.** "Hecha" con evidencia y sin actividad derivada: el candado lo bloquea.
   Agregar la actividad "[PRUEBA] …" y cerrarla. La otra: "Saltar" con motivo.
5. **Semana pasada:** "‹ Anterior" no tiene el botón.
6. **Validación:** sin disparador ("Elige qué la provocó."), sin proyecto ("Elige el
   proyecto.") o sin "¿Qué pasó?" ("Escribe qué pasó.") no se registra; el textarea no
   pasa de 500.
7. **Director:** Rutina de PRUEBA (con "Incluir el CSA de prueba"): las dos filas con sus
   chips, el texto y el "(2)", en solo lectura y sin el botón.

**Pasos de prueba de lo acordado en vivo (3 dic)** (cuenta de Valentina, CSA `PRUEBA`; en
claude.ai con el conector Revore_supabase). Los títulos de prueba empiezan con "[PRUEBA]".

1. **Dictar.** A Claude: "Registra que tengo que enviar un correo a Axel mañana a las 10,
   la métrica es correo enviado". En Propuestas aparece un grupo "Acordado en
   conversación" con el chip "Sin nota de reunión" y debajo "{contexto} · {fecha}". No
   tiene "Abrir nota", ni cita, ni fila de evidencia. La tarjeta funciona igual (Falta,
   Guardar cambios, Aceptar, Descartar).
2. **Vincular.** A Claude: "vincula la nota de esta junta", con un Google Doc de prueba de
   hoy. Al recargar, la tarjeta está en el grupo de esa nota, con "Abrir nota", la
   evidencia que creó el vínculo y el chip "Acordado en vivo" (el contexto sale al pasar
   el mouse). El grupo "Acordado en conversación" ya no está.
3. **Aceptar.** Completar lo que falte y aceptar. En Compromisos, el detalle del
   compromiso muestra "Hora: 10:00", "Fuente: acordado en conversación — …" y "Nota de la
   reunión" con el título de la nota como liga, que la abre en pestaña nueva. En Propuestas → "Ver
   resueltas", la columna Nota liga a la nota.
4. **Notas de Gemini:** los grupos de siempre se ven y funcionan igual (título, fecha,
   "Abrir nota", evidencia, "Aceptar todo"), ordenados por fecha junto con los de
   conversación.

**Pruebas unitarias (Karma/Jasmine):**

- Fase 0: `semana.spec.ts` (incluidos los cambios de año), `errores.spec.ts` (una prueba
  por fila de §3.5) y `cliente-consola.service.spec.ts` (0 filas es error, y el builder no
  tiene delete ni upsert, revisado al compilar).
- Fase 1: `rutina.logica.spec.ts` (orden de filas, KPI, casillas, quién escribe, PRUEBA
  fuera del selector del director, validación de formularios y prefijo [PRUEBA]), más
  fechas en hora de México y el builder de lectura con solo `select`.
- Ajustes de la fase 1: reabrir (solo hecha, dueño, semana en curso), `csa.spec.ts`
  (selector y dueño), `formularios.spec.ts` y `actividad.logica.spec.ts` (cuatro
  elementos, [PRUEBA] en títulos y personas, alta de persona).
- Fase 2: `compromisos.logica.spec.ts` (días al vencimiento, filtros, KPIs, orden,
  subtítulo, validación y solo-lo-que-cambió).
- Propuestas: `propuestas.logica.spec.ts` (agrupar por nota, banderas, instancias para
  evidencia, cartera, solo-lo-que-cambió con proyecto y cliente, validaciones, lo que
  propuso Claude), el hint `propuesta` en `errores.spec.ts` y fechas con hora.
- Filtros y cliente/proyecto (2 dic): `compromisos.logica.spec.ts` reescrito (filtros en
  la URL de ida y vuelta, estados, tarjetas y atajos, opciones de persona y proyecto,
  "Cliente · Proyecto", opciones agrupadas, fuera de cartera, las tres columnas juntas,
  derivada fija); reabrir saltadas; persona sugerida por nombre.
- Propuestas v2: notas de Claude (qué resaltan y cómo se clasifican), junta interna,
  faltantes y aviso de incompleta; `detalle.logica.spec.ts` (etiquetas, continuaciones,
  cita sin comillas, texto libre).
- Estadísticas: `estadisticas.logica.spec.ts` (umbrales, porcentajes sin saltadas, colores
  y semana en curso neutra, borde de fila, chips sin semanas vacías, tarjetas sin PRUEBA,
  barras de 4 semanas, tooltips) y los hints `sin_acceso` / `semana` en `errores.spec.ts`.
- Configuración: `configuracion.logica.spec.ts` (CSAs con PRUEBA al final, semanas de la
  vista previa, chips con filas, opciones de cadencia por catálogo, "Estándar" = `[]`,
  motivos de "no se genera", chip de origen, tarjetas y bloques, precarga desde las
  reglas, proyectos usados en otra reunión, "Siguen con su reunión propia", nombre
  automático, validación, `p_reuniones` con "Sin reunión", historial y la respuesta de
  guardar); `cartera.spec.ts` (proyectos de `proyecto_ids` con nombre de la lista madre,
  nunca el nombre de la reunión como proyecto); reuniones agrupadas en
  `rutina.logica.spec.ts` y `compromisos.logica.spec.ts`; el hint `config` en
  `errores.spec.ts`.
- Altas y retiros del catálogo: `configuracion.logica.spec.ts` (catálogo en `orden` con
  cadencia, unidad, "La genera" y estado "Desde S50", bordes de año, retiradas con su
  último retiro, historial del catálogo, aviso de filas pendientes, cadencias por unidad,
  posición, validación del alta, rutina del CSA con clientes y notas, quitada por
  `quitada_del_csa` o por la regla de cartera, aviso de quitada, "Aplicar también a" solo
  con activas); el hint `catalogo` en `errores.spec.ts`.
- "Para quién" y eliminar (11 dic): `configuracion.logica.spec.ts` (CSA asignados por
  instancia con PRUEBA al final, columna "Para" con "y N más" y tooltip, precarga sin CSA
  dados de baja, ids y validación de "Solo algunos CSA", misma asignación, "Cambio de CSA"
  y "Eliminación" con el nombre de una eliminada, avisos al eliminar y al reactivar, y la
  tabla de un CSA solo con lo suyo y el chip).
- Acordado en vivo: `propuestas.logica.spec.ts` (sin nota agrupa por contexto y fecha;
  con la nota vinculada se junta con su grupo y su evidencia; notas y conversaciones por
  fecha; la clave del grupo); `detalle.logica.spec.ts` (las formas que escribe la base:
  nota de Gemini, dictado sin nota, dictado con la nota ya vinculada y nota vinculada
  después como bloque propio; la línea vacía cierra el campo; cita en dos líneas; título y
  liga partidos en la última raya; etiqueta desconocida que no se pega; ligas en el texto
  con puntuación y paréntesis, solo http/https).
- Mini-sesión (11 dic): `rutina.logica.spec.ts` (los cinco disparadores y cuáles van con
  atención, valor vacío o desconocido, cadencia "por evento" con o sin acentos, qué
  instancias aplican por vigencia y asignación y en qué orden, proyectos por cliente sin
  repetir, clientes distintos, validación por unidad y el límite de 500, "(2)" y su orden);
  `propuestas.logica.spec.ts` (la etiqueta "(2)" en "Ligar a la rutina"); el hint
  `por_evento` en `errores.spec.ts`.
- Pestañas (15 dic): `navegacion.spec.ts` (el director conserva `?csa=`; sin CSA elegido
  o para el CSA, nada).
- Total: 200 pruebas, todas pasan contra los tipos generados.
- Siguientes fases: el cálculo de fechas L−30 y cada repo con un cliente simulado.
- **Cómo correrlas hoy:** `ng test` falla en todo el repo por dos problemas previos que no
  son de este módulo: al target `test` de `angular.json` le falta
  `stylePreprocessorOptions.includePaths: ["src/theme"]`, y
  `revenue-model-layout.component.spec.ts` importa un componente que ya no existe. Para la
  fase 0 se corrieron con un tsconfig temporal que solo incluye los specs de consolas y
  con el `includePaths` agregado solo durante la corrida (pregunta 11).

**Revisión antes de cada commit:** dentro del módulo, `grep` de `.delete(`, `.upsert(`,
`createClient`, `service_role` y `sb_secret` debe dar 0.

**Git:**

- Todo va en la rama `consolas`, con un commit por fase.
- Push solo a `origin/consolas` y solo cuando lo apruebes. Nunca a `main` ni a producción.

**Archivos compartidos que tocó la fase 0** (fuera del módulo):

- `private.routes.ts`: la ruta `consolas`.
- `menu.json`: la entrada "Consolas".
- `tsconfig.json`: el alias `@consolas/*`.
- `guardian.guard.ts`: `/dashboard/consolas` en la condición de Sales Tools.
- `.gitignore`: `referencia/`.

**Fase 1:** solo `.gitignore` (`supabase/.temp/`, el estado local del CLI de Supabase).

---

## 7. Pendientes y preguntas abiertas

Resueltas el 26 nov: tipos generados (hecho), cuenta del CSA `PRUEBA` (la de Axel), su
rutina (3 filas de cartera por semana) y filas de prueba permanentes (se aceptan).

### Preguntas

**De la rutina**

3. ~~Mini-sesión por disparador.~~ Resuelta el 3 dic: no sale en el plan; la crea el CSA
   cuando ocurre. Construida el 11 dic: "Nueva mini-sesión" en la Rutina (pantalla 1).

**Afectan pantallas concretas**

4. **Captura del semáforo.**
   - ¿Quién captura: cada CSA sus proyectos, o el director?
   - ¿Qué semana: la que acaba de cerrar?
   - ¿Qué métricas son obligatorias?
   - ¿El color se elige a mano, o se calcula del % con `semaforo_reglas`?
5. **Permisos entre CSAs.** RLS deja que cualquier staff actualice las filas de cualquier
   CSA. ¿Se queda así, con el filtro por CSA solo en pantalla, o se cierra con una
   migración?
6. **Motivo de "no cumplida".** Cancelar espera su columna. ¿"No cumplida" también pide
   motivo? Si sí, ¿en `detalle` o en la columna nueva?
7. **Supuestos vigentes del expediente** (meta mensual, ticket, contactabilidad…). ¿Salen
   de `Metas.details`, o se capturan en el expediente?
8. **Vistas `v_*`.** Según los tipos generados existen `v_escalamientos_detectados`,
   `v_funnel_semanas`, `v_portafolio_funnel` y `v_portafolio_semana` (no hay
   `v_gates_tablero` ni `v_cumplimiento_director`). ¿Tienen `security_invoker`? Si no,
   las pantallas 7 y 8 calculan en el navegador.
9. **`rutina_proyectos_ajustes`.** ¿El generador ya la aplica? Asumo que sí y que la
   pantalla de rutina no filtra con ella.

**De producto y marca**

10. ~~Colores del semáforo.~~ Resuelta el 3 dic para Estadísticas: los de la app
    (`$aux-color`). Rutina y Compromisos siguen sin semáforo.
22. **Orden de pestañas del director.** Hoy: Propuestas · Compromisos · Rutina ·
    Estadísticas · Configuración. Las instrucciones de Estadísticas y de Configuración
    dicen "Rutina · Compromisos · Estadísticas · Configuración"; cambiar el orden de Rutina
    y Compromisos también lo cambia para el CSA. ¿Se queda así?

**Del repo**

11. **`ng test` roto.** ¿Arreglo en esta rama los dos problemas previos de §6 (una línea
    en `angular.json` y un import en un spec de revenue), en un commit aparte?

**De la fase 1 (rutina construida)**

12–14 resueltas el 26 nov (§0).

15. ~~Reabrir una saltada.~~ Resuelta el 2 dic: sí, con las mismas reglas que una hecha.

**De la fase 2 (compromisos construida)**

16. ~~De dónde salen los proyectos en Compromisos.~~ Resuelta el 2 dic: de la cartera del
    CSA (su rutina), nunca texto libre.
17. ~~Filtro por omisión.~~ Resuelta el 2 dic: Estado = Pendiente + En proceso.
18. ~~"Esperan conversación".~~ Resuelta: la quitó Axel el 2 dic 2026; la tarjeta ahora es
    Cumplidos.
19. **Personas de prueba.** Las personas que crea `PRUEBA` llevan "[PRUEBA]" y se ocultan
    a los CSAs reales. `responsables` es una tabla global, así que quedan ahí hasta que
    las limpies junto con las actividades.

**Del panel de propuestas (2 dic)**

20–21 resueltas el 2 dic: el staff lee todo (el CSA filtra por su `usuario_id`; el
director, solo lectura). La guía ya tiene liga (`nucleo/enlaces.ts`).
