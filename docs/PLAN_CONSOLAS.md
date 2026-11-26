# Plan: Consolas del CSA y del Director en la plataforma

**Estado:** aprobado con las decisiones del 25 y 26 nov 2026 (§0). Fase 0 aprobada y
probada. Fase 1 (rutina del CSA) construida en la rama `consolas`, sin push, en revisión.
· **Rama:** `consolas`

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
| **Consolas · Rutina (fase 1)** | `consolas/csa/rutina` | lee `rutina_instancias`, `rutina_catalogo`, `escalamientos` y `consola_usuarios` (director: lista de CSAs); actualiza `rutina_instancias` e inserta en `actividades` (sesión) |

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

`[0]` marca lo construido en la fase 0.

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
│   ├── rutina.repo.ts                  [1] catálogo, instancias, hecha, saltada, casillas
│   ├── actividades.repo.ts             [1] derivadas de una instancia; fase 2 lo amplía
│   ├── escalamientos.repo.ts           [1] vivos de un CSA (lectura); fase 5 escribe
│   ├── semaforo.repo.ts                fase 3
│   ├── expedientes.repo.ts             fase 3
│   ├── catalogos.repo.ts               fase 4
│   └── listas-madre.repo.ts            fase 2 (Desarrolladores y Proyectos, solo lectura)
├── compartido/
│   ├── aviso-error/                    [0] aviso en línea
│   └── estilos/_consolas.scss          [0] tokens y clases de marca; [1] notas, estados, campos
├── csa/
│   ├── rutina/                         [1] pantalla, panel de instancia, lógica (+ spec)
│   └── compromisos/ semaforo/ portafolio/ cliente/ plantillas/ estadisticas/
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
| 3 | `csa/semaforo` | Captura del semáforo semanal | sin mockup | por definir (pregunta 4) | 3 |
| 4 | `csa/portafolio` | Portafolio | CSA 01 | csa, director | 3 |
| 5 | `csa/cliente/:desarrolladorId` | Expediente del cliente | CSA 02 | csa, director | 3 |
| 6 | `csa/plantillas` | Plantillas: el estándar | CSA 05 | csa lee y aplica; director además importa | 4 |
| 7 | `csa/estadisticas` | Estadísticas | CSA 06 | director | 4 |
| 8 | `director/portafolio` | Portafolio hoy | Director 1 | director | 5 |
| 9 | `director/escalamientos` | Escalamientos | Director 2 | director | 5 |
| 10 | `director/actividades` | Actividades (reusa la 2, sin filtro de CSA) | Director 4 | director | 5 |
| 11 | `configuracion` | Usuarios de las consolas, solo lectura | Revo OS | director | 6 |

- **Parámetros de consulta:** la semana va como `?semana=2026-S48`. Cuando el director
  mira la consola de un CSA, se agrega `?csa=Gina`.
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
   cada fase, cuando la pantalla que las usa existe. Después de la fase 1:
   - `tabla(nombre: TablaConsola)` (select, insert y update): `rutina_instancias`,
     `actividades`.
   - `lectura(nombre: TablaLectura)` (solo select): `consola_usuarios`,
     `rutina_catalogo`, `escalamientos`. Aquí van los catálogos, el directorio y lo que
     todavía no tiene pantalla que lo escriba. Las tablas madre (`Desarrolladores`,
     `Proyectos`) entrarán aquí en la fase 2.
   - `funcion(nombre: FuncionConsola)`: `consolas_semana_actual`.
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
- **Semáforo:** verde, ámbar y rojo apagados del mockup (`#2F7D5B`, `#9C6F1E`,
  `#A8342F`). Están fuera de la paleta y siguen pendientes de aprobación (pregunta 10).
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
  - Reabrir (hecha → pendiente): solo el CSA dueño, solo en la semana en curso, con
    diálogo de confirmación. La base limpia `hecha_en`; la evidencia, la justificación y
    las derivadas se conservan y el formulario arranca con ellas.
  - `actividades.insert` para la actividad derivada, con el formulario compartido de
    actividad: acción, rol del responsable, persona (opcional, de `responsables`), fecha y
    métrica de éxito, más `origen = 'rutina'`, `instancia_id` y
    `creado_por = 'csa:<csa_nombre>'`. Proyecto: el de la instancia si lo tiene; si no,
    uno opcional de los proyectos del CSA en su rutina de la semana en curso (por omisión
    "Ninguno"; el CSA de prueba no tiene). Si el CSA es `PRUEBA`, el título se guarda con
    "[PRUEBA]".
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
- **Fuera de la fase 1:**
  - Reabrir una instancia saltada (la base solo confirmó hecha → pendiente).
  - La mini-sesión por disparador (pregunta 3).
- **Supuesto:** el generador ya aplica `rutina_proyectos_ajustes`; la pantalla no filtra
  con ella (pregunta 9).

**2. Compromisos y actividades (mockup 03) · fase 2**

- **Lee:**
  - `actividades` del CSA con `responsables` (nombre, tipo, organización).
  - Filtros del mockup: Todos, Vencidos y por vencer, Verificables por dato, Cualitativos
    y De checklist.
  - `Proyectos` y `Desarrolladores`, para elegir proyecto y cliente.
- **Escribe:**
  - `actividades.insert` con los 4 elementos: acción, responsable, fecha y métrica de
    éxito, más `proyecto_id`, `proyecto_nombre` y `cliente_nombre` de la lista madre.
  - `actividades.update` de estatus (pendiente, en proceso, cumplida, no cumplida),
    fecha, responsable, evidencia y detalle.
  - `responsables.insert` cuando la persona es nueva.
  - **Sin cancelar** hasta que exista la columna del motivo (decisión 8).
- **CSA `PRUEBA`:** el título se guarda siempre con el prefijo "[PRUEBA]"; la UI lo pone
  y no deja quitarlo.
- **En pantalla:** KPIs de abiertos, vencidos y "esperan conversación". "Verificados
  solos" y el veredicto contra el dato de ventas quedan para después.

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

**7. Estadísticas (mockup 06), solo director · fase 4**

- **Lee:** `rutina_instancias` de las últimas 4 semanas (semana, CSA, estatus y
  `sin_hallazgos`), `actividades` (CSA, estatus y vencimiento) y los checklists
  aplicados.
- **Escribe:** nada.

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
| 1. Rutina | Pantalla 1, con evidencia por URL | Con `PRUEBA`: marcar hecha, saltar y rutina diaria funcionan, y el candado de la base se ve bien (pasos abajo) | Construida, en revisión |
| 2. Compromisos | Pantalla 2 y responsables, sin cancelar | Con `PRUEBA`: se crea y se cierra una actividad "[PRUEBA] …" con los 4 elementos | — |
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

**Pruebas unitarias (Karma/Jasmine):**

- Fase 0: `semana.spec.ts` (incluidos los cambios de año), `errores.spec.ts` (una prueba
  por fila de §3.5) y `cliente-consola.service.spec.ts` (0 filas es error, y el builder no
  tiene delete ni upsert, revisado al compilar).
- Fase 1: `rutina.logica.spec.ts` (orden de filas, KPI, casillas, quién escribe, PRUEBA
  fuera del selector del director, validación de formularios y prefijo [PRUEBA]), más
  fechas en hora de México y el builder de lectura con solo `select`.
- Total: 55 pruebas, todas pasan contra los tipos generados.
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

3. **Mini-sesión por disparador.** ¿La crea el CSA a mano (insert en
   `rutina_instancias`) o el generador?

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

10. **Colores del semáforo.** El verde, el ámbar y el rojo apagados del mockup están fuera
    de la paleta de marca. ¿Se aprueban?

**Del repo**

11. **`ng test` roto.** ¿Arreglo en esta rama los dos problemas previos de §6 (una línea
    en `angular.json` y un import en un spec de revenue), en un commit aparte?

**De la fase 1 (rutina construida)**

12–14 resueltas el 26 nov (§0).

15. **Reabrir una saltada.** La base confirmó hecha → pendiente. ¿También saltada →
    pendiente? Por ahora "Reabrir" solo aparece en instancias hechas.
