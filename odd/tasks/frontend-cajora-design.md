# Frontend farmacia con diseño Cajora

Adoptar la geometría y anatomía visual de Cajora POS en el frontend de farmacia, conservando la identidad de color clínica. El frontend de farmacia parte de un scaffold vacío: esta feature construye la aplicación completa por entregas.

## Specs

- **S1.** El esquema de colores es el de farmacia, decidido con el usuario: primario `#0ea5e9` con hover/activo `#0284c7`, semánticos verde éxito, ámbar stock bajo, rojo vencido, y badge de receta en azul `#0ea5e9`/`#0284c7`. El primario de Cajora (`#2f6b4f`) no se usa.
- **S2.** La geometría se copia de Cajora: "los bordes son más redondeados en cajora así que vamos a implementar lo mismo". Controles, tarjetas y tablas a radio `1rem`; el marco de contenido del shell a `20px`; íconos circulares a `50%`.
- **S3.** El resultado debe verse "prácticamente igual" a Cajora: sidebar fija de 224px con ítems `padding: 8px 12px`, `border-radius: 1rem`, `gap: 12px`, íconos de 16px, etiquetas de sección de 11px en mayúsculas con `letter-spacing: 0.08em` y opacidad 0.55; marco de contenido con `border-radius: 20px`, borde de 1px y `margin-left: calc(224px + 12px)`.
- **S4.** Se mejora "el login" y "absolutamente todo": el login es el split de Cajora, columnas `minmax(0, 0.92fr)` / `minmax(0, 1.08fr)`, panel de marca con degradado y dos círculos concéntricos, panel de formulario con `padding: 3rem 3.5rem`, título de `2rem` con peso 800, inputs de `0.85rem 1rem` a radio `1rem` y CTA full-width de `0.9rem 1.25rem` a radio `1rem`.
- **S5.** Las tablas siguen el patrón de Cajora: tarjeta a radio `1rem`, cabecera con celdas `padding: 10px 16px` en 11px mayúsculas sobre `--muted`, filas de `56px` de alto, celdas de 13px con `padding: 10px 16px` y hover sobre `--accent`.
- **S6.** Los diálogos siguen el patrón de Cajora: radio `1rem`, `padding: 24px`, `width: 90%`, `max-width: 380px`, título de 16px, cuerpo de 14px y botones `8px 16px` a radio `1rem` en 13px.
- **S7.** La filosofía de superficie de Cajora se conserva: bordes de 1px en lugar de sombras, con el marco del shell como única excepción.
- **S8.** Se mantienen las pilas declaradas por las specs de farmacia: React 19, React Router 7, CSS Modules sin Tailwind, `lucide-react` para íconos y `recharts` para gráficos.
- **S13.** Los filtros de las pantallas de listado siguen el patrón de Cajora: "ahora lo que haras es mejorar el diseno de los filtros, mira como cajora lo hace primeramente, asi mismo quiero, como cajora". Se copia la anatomía real de la barra de filtros de Cajora, no una interpretación propia.
- **S12.** El backend del sistema de farmacia implementa SSE y tiempo real guiado por el backend de Cajora: "quiero que al igual que cajora implementes en el backend todo el sse y tiempo real, guiate de backend fastify de cajora, implementalo aqui el sse". El transporte, la autenticación del stream, el catálogo de eventos y el fan-out deben seguir el patrón que Cajora ya tiene en producción, adaptados al dominio de farmacia.
- **S11.** El POS se ve como el de Cajora pero minimalista: "que el diseño del pos se parezca al de cajora, este es el actual … pero lo quiero minimalista como el de cajora". Un solo marco, un solo divisor vertical, sin título de página, sin tarjetas apiladas, sin bordes duplicados: el estado vacío es un ícono y una línea, y el total en tipografía grande es el ancla del panel derecho. El marco nunca crece con el contenido, para que las esquinas inferiores se vean siempre.
- **S10.** Cada registro de una tabla es clickeable y abre un panel que se desliza de derecha a izquierda, como en Cajora: "que cada registro de una tabla sea clickeable y me abra el modal deslizable de derecha a izquierda". El panel lleva el detalle del registro y acciones en el pie. El login se parece al de Cajora: "que la pantalla de login se parezca a la de cajora", con su shell de borde de 1px sin radio y `min-height: calc(100svh - 6rem)`. El marco de contenido mantiene el radio y el sidebar no lleva borde a la par: "el contenido esta como con un border radius y el disebar no tiene a la par un borde".
- **S9.** La entrega se hace en tres partes acordadas: (1) fundación, shell, login, cliente API, auth y guardas, POS y medicamentos; (2) categorías, clientes, recetas, proveedores, compras, inventario, ventas y facturas; (3) reportes, usuarios, ajustes, auditoría, impresoras y NotFound.

## Tasks

- [x] T1 — Tokens de diseño y estilos globales (S1, S2, S7, S8). Route: inline. Commit: 2dcb943.
- [x] T2 — Primitivas compartidas (S2, S5, S6, S7). Route: worker. Commit: 2dcb943.
- [x] T3 — Cliente API, tipos y errores contra `http://localhost:3001/api/v1` (S8). Route: worker. Commit: ee1cd12.
- [x] T4 — Auth: store, provider, guardas por rol, persistencia y refresh (S8). Route: worker. Commit: ee1cd12.
- [x] T5 — AppShell: sidebar de 224px, grupos, UserMenu, ThemeToggle, drawer móvil (S3). Route: inline. Commit: 3108809.
- [x] T6 — Login y registro de farmacia con el split de Cajora (S4). Route: inline. Commit: 3108809.
- [x] T7 — POS: carrito, escaneo, métodos de pago y venta (S3, S5). Route: worker. Commit: 6852e2c.
- [x] T8 — Medicamentos: listado paginado, búsqueda, alta y edición (S5, S6). Route: worker. Commit: 6852e2c.
- [x] T9 — Router, providers, `index.html` y ventana de Tauri (S3, S8). Route: inline. Commit: d0cc786.

### Entrega 2

- [ ] T10 — API restante: compras, inventario y lotes, facturas y reportes (S8). Route: worker. Commit: pendiente.
- [x] T11 — Categorías y proveedores: CRUD con tablas y modales (S5, S6). Route: worker. Commit: pendiente.
- [x] T12 — Clientes y recetas: historial de compras y validación de recetas (S5, S6). Route: worker. Commit: 391c335.
- [x] T13 — Inventario y compras: lotes, vencimientos, recepción de órdenes (S5, S6). Route: worker. Commit: 259d277.
- [x] T14 — Ventas y facturas: historial, detalle y anulación (S5, S6). Route: worker. Commit: 259d277.
- [x] T15 — Router y wiring de las ocho pantallas nuevas (S3, S9). Route: inline. Commit: 6cdb5e3.

### Entrega 3

- [x] T16 — API de usuarios e impresoras (S8). No hay API de auditoría. Route: worker. Commit: 443fb30.
- [x] T17 — Reportes: KPIs, gráficos de ingresos y productos top (S3, S5). Route: worker. Commit: 973e907.
- [x] T18 — Usuarios y ajustes, con panel de impresoras (S5, S6). Route: worker. Commit: 8b439c8.
- [x] T19 — Cierre del router y carga diferida de reportes (S3, S9). Route: inline. Commit: 3bac373.
- [x] T20 — Paneles deslizables por click de fila en las once tablas (S10). Route: worker. Commit: e73d6aa.
- [x] T21 — Login a pantalla completa y marco sin borde de sidebar (S10). Route: inline. Commit: d29f6ab.

### SSE y tiempo real

- [x] T23 — Hub SSE: registro por sucursal, pub/sub de Redis, heartbeat y apagado ordenado (S12). Route: worker. Commit: 7b9bf29.
- [x] T24 — Emisión de eventos en los doce controladores con mutación, 35 eventos (S12). Route: worker. Commit: pendiente.
### Filtros

- [ ] T26 — Primitivas de filtro: FilterBar, SearchField, FilterButton con contador, panel inline y Limpiar (S13). Route: worker. Commit: pendiente.
- [x] T27 — Aplicar el patrón en medicamentos, categorías, clientes y proveedores (S13). Route: worker. Commit: 890bfd0.
- [x] T28 — Aplicar el patrón en ventas, facturas, compras, usuarios, recetas e inventario (S13). Route: worker. Commit: 890bfd0.
- [ ] T25 — Consumo realtime en el frontend: invalidación de listas al recibir eventos (S12). Route: pendiente. Commit: pendiente.

## Log

**L1.** "Ahorita mismo quiero que lea pues lo que es el backend y quiero que lea el frontend. Cuando lo hagas quiero que mejores todo, vamos a mejorar todo. ahí yo tengo este lo que es la carpeta de cajora cajora ya sabes que es el punto de venta en el que llevo trabajando mucho tiempo a mi me gusta mucho el diseño de cajora verdad ahora lo que vamos a hacer es adaptarlo al diseño de este de esta farmacia vamos a mejorar el diseño ahorita mismo los bordes son más redondeados en cajora así que vamos a implementar lo mismo el esquema de colores no lo cambié el esquema de colores que tiene ahorita el sistema de farmacia está bueno así que mejorar todo mejor el login mejorar absolutamente todo teniendo en cuenta el diseño que tiene cajora que es la aplicación web si va a probar entrar la carpeta de frontend de cajora y usar boom solamente usar boon def para que me el diseño con más detalle y copiate el diseño de cajora que esté pues prácticamente igual solamente que el esquema de colores que sea el que está actualmente en la farmacia"

**L2.** Exploración inicial: `frontend/src` contiene solo `App.tsx`, `App.css`, `main.tsx`, `vite-env.d.ts` (demo de Tauri). Sin router, sin páginas, sin tokens, sin login. `git log -- frontend/src` confirma que nunca existió otra implementación. Las specs de farmacia no definen valores de paleta: `specs/modules/frontend/02-design.md:17-19` delega a `src/index.css`, inexistente. Único literal en las specs: `02-design.md:21` badge de receta azul celeste `#0ea5e9`/`#0284c7`.

**L3.** Referencia visual disponible en `cajora-pos/frontend` (copia vendorizada dentro de este repo). El path `01-REPOS/CAJORA-REPO/frontend` fue bloqueado por política, así que toda la geometría se toma de la copia vendorizada. Tokens de Cajora en `cajora-pos/frontend/src/index.css:37-140`.

**L4.** Decisión del usuario sobre paleta: "Azul clínico Rx (#0ea5e9 / #0284c7)" — el único color literal de las specs de farmacia, con neutros claro/oscuro nuevos y geometría 100% Cajora.

**L5.** Decisión del usuario sobre alcance: "Fundación + núcleo primero, después el resto" — entrega 1 con design system, AppShell, login, cliente API, auth y guardas, POS y medicamentos.

**L6.** Backend confirmado: Fastify 5 + Drizzle en `/api/v1`, JWT de acceso de 900 s con refresh de 7 días, rotación de sesión en `POST /auth/refresh`. Roles `admin | farmaceutico | cajero | bodeguero`; solo `admin` tiene guarda propia. Envoltura de paginación `{ data, meta: { page, limit, total, totalPages } }`; errores `{ message }`; sin envoltura de éxito. Puerto por defecto 3001.

**L7.** Contrato real de auth leído en `backend-fastify/src/modules/auth/domain/auth.types.ts`: `IAuthResponse = { message, user, store, accessToken, refreshToken }`. `IUserResponse` usa snake_case (`email_verified`, `store_id`, `created_at`, `updated_at`) y el nombre de la sucursal vive en `store.name`, no en el usuario. Se corrigió el contrato de los workers de API y auth antes de que cerraran.

**L8.** Decisión de ruteo: `/` redirige a `/pos` en la entrega 1 porque `/reports` (destino indicado por `specs/modules/frontend/03-architecture.md:59-68`) llega en la entrega 3. Las 14 pantallas pendientes se registran con una vista "en preparación" explícita para que la navegación no tenga enlaces muertos.

**L9.** Advertencia de accesibilidad registrada para el usuario: `#0284c7` como relleno de botón con texto blanco da 4.04:1, por debajo del 4.5:1 de WCAG AA. El resto de los pares pasa. Si el usuario pide AA estricto, el relleno baja a `#0369a1` (5.9:1) dentro de la misma familia.

**L10.** `formatCurrency` usa `Intl` con locale `es-EC`, por lo que el separador decimal es coma (`$12,50`). Es lo correcto para Ecuador y se conserva, aunque el ejemplo del handoff hubiera sido `$12.50`.

**L11.** Los dos workers de páginas murieron a mitad de camino cuando el host reinició el proceso padre. El trabajo en disco sobrevivió: `usePosCart.ts`, `SaleSearch.tsx`/`.module.css`, `CartLine.tsx`/`.module.css` y `useMedicinesQuery.ts` compilaban sin errores. Se relanzaron con alcance reducido —solo `Pos.tsx`, `SaleSummary`, `Medicines.tsx` y `MedicineModal`— con la instrucción explícita de leer y reutilizar lo existente.

**L12.** El backend no tiene campo `notes` en la venta: ni `CreateSaleDtoSchema`, ni la tabla `sale`, ni `SalePayload` lo declaran, aunque `specs/modules/api/11-sales.md:43` lo liste. Se omitió el control de notas en el POS: enviarlo exigiría una migración y un cambio de DTO, y agregar solo el textarea descartaría la nota del usuario en silencio.

**L13.** Verificación de la entrega 1: `npx tsc --noEmit` sin diagnósticos, `pnpm build` correcto (1826 módulos, 324 kB de JS, 103 kB gzip), dev server sirviendo en `http://localhost:1420`. Sin hex sueltos, sin `any`, sin `@ts-ignore`, sin TODO en `src/components`, `src/pages`, `src/lib` ni `src/providers`. El login end-to-end no se pudo probar: el backend no respondía en el puerto 3001 y no hay Postgres ni Redis levantados.

**L14.** Límite de la rebanada: 8.975 líneas autoradas en 5 commits sobre `feat/frontend-cajora-design`, muy por encima del objetivo de ~400 líneas por rebanada. Es una sola feature de aplicación nueva, así que se entrega completa; al publicar hay que decidir la forma de entrega (un PR grande o PRs encadenados por capa).

**L15.** El usuario autorizó continuar: "si segui". Arranca la entrega 2 (S9, parte 2). El orden es en dos oleadas porque las pantallas dependen de módulos de API que todavía no existen: primero se completan `purchases`, `inventory`, `invoices` y `reports` contra sus DTO, y después se construyen las cuatro pantallas en paralelo con superficies disjuntas, para que ningún worker toque `lib/api/index.ts` ni `App.tsx`.

**L16.** Defecto de backend descubierto al cablear los filtros: los DTO de query usan `z.coerce.boolean()`, que aplica `Boolean(valor)` a la cadena cruda, así que `?is_active=false` llega como `true`. Afecta a `is_frequent` en clientes, a `active`, `requires_prescription`, `is_controlled`, `low_stock` y `out_of_stock` en medicamentos, y a `is_active` en proveedores. Los filtros Booleanos de la interfaz mostraban el conjunto contrario al pedido. Se delegó la corrección con test unitario propio y la suite del backend debe quedar verde antes de aceptarla.

**L17.** Se alineó `Modal` a `border-radius: var(--radius-lg)` (1rem) porque estaba en `--radius-xl` (1.25rem) y rompía la consistencia con `ConfirmDialog`, que ya seguía la geometría de Cajora de S6.

**L18.** Tres huecos del backend que obligaron a adaptar la interfaz, todos registrados antes que silenciados:
- No existe listado de stock por producto: `inventoryApi.list` devuelve movimientos y el backend solo expone `/low-stock` y `/product/:medicineId`. La vista Stock se alimenta de `medicinesApi.list`, que sí trae stock y umbral, y proyecta las filas al tipo `ProductStock`.
- La respuesta de lote no mapea `initialQuantity` aunque la columna existe en la base, así que la tabla de lotes muestra una sola columna Cantidad.
- Ningún endpoint lleva una orden a `pendiente`: `create` escribe `borrador`. El estado se ofrece porque el enum existe, pero solo es alcanzable por escritura directa en la base.
- Tampoco hay filtro por `status` en la query de facturas, así que el filtro de estado se aplica sobre la página ya traída y el total del paginador no lo refleja.

**L19.** `ConfirmDialog` no expone slot de `children`, así que la anulación con motivo obligatorio se construyó con `Modal` y `Button` danger: misma geometría, distinto componente. Es una carencia de la primitiva, candidata a reforzar en la entrega 3.

**L20.** Se eliminaron los últimos literales de color del frontend: el panel de marca del login pasó a tokens `--brand-*`, los tints de alerta y el velo del drawer a `color-mix` sobre tokens semánticos, y el fallback del logo a `currentColor`. Verificación de la entrega 2: `npx tsc --noEmit` sin diagnósticos, `pnpm build` correcto con 433 kB de JS (129 kB gzip).

**L21.** Límite de la rebanada acumulada: 18.242 líneas autoradas en 11 commits. Es la construcción de una aplicación completa desde un scaffold vacío, no una serie de cambios pequeños; al publicar hay que decidir entre un PR único o PRs encadenados por capa.

**L22.** La corrección del backend quedó verificada de forma independiente por el padre: `pnpm test` con 16 archivos y 215 tests verdes, `npx tsc --noEmit` sin salida y `pnpm-lock.yaml` sin modificar. El worker además consolidó un helper local que ya existía en `batch-inventory.dto.ts` y que no estaba en mi lista: solo aceptaba `"true"` y `"false"`, así que `"1"` y `"0"` caían a `z.boolean` y fallaban.

**L23.** Arranca la entrega 3 (S9, parte 3). Mismo patrón de dos oleadas: primero los módulos de API de usuarios e impresoras —y auditoría solo si el backend la expone— y después las pantallas en paralelo.

**L24.** `/audit` se elimina de la navegación y del router: `grep -ril audit backend-fastify/src` no devuelve nada y `routes.ts` no registra ningún plugin de auditoría. Se prefiere no ofrecer la pantalla antes que un enlace que abre una vista vacía.

**L25.** Reportes entra con `lazy` y `Suspense` porque `recharts` lo lleva a 399 kB (117 kB gzip) en su propio chunk; el bundle principal no lo descarga. `RouteFallback` reemplaza al `ComingSoon` eliminado, que quedó sin uso al cablear las últimas rutas.

**L26.** Tres límites del backend que condicionan lo que muestran los reportes, todos visibles en pantalla:
- `revenue_30d` es una ventana fija de 30 días: la tendencia y el KPI de ingresos del período se recortan a esa ventana y subestiman rangos más largos. `financial.cash_flow` sí cubre el rango completo.
- `sales_by_payment` es de hoy y `top_products_week` de los últimos 7 días, así que las tarjetas se rotulan con esos períodos y no con el rango elegido.
- `UserUpdateDtoSchema` no acepta `password`: el formulario de edición muestra el campo deshabilitado con una nota, en lugar de un input que zod descartaría en silencio.

**L27.** Verificación final de la entrega 3: `npx tsc --noEmit` sin diagnósticos, `pnpm build` correcto con 1895 módulos, bundle principal de 463 kB (136 kB gzip) y chunk de Reportes de 399 kB (117 kB gzip). Cero literales de color, cero `any`, cero `@ts-ignore`, cero TODO en `src/`. Los tres `style` en línea restantes son datos calculados en runtime (ancho y alineación de columna, porcentaje de barra), no valores visuales.

**L28.** Total de la feature: 22.091 líneas autoradas en 16 commits sobre `feat/frontend-cajora-design`. Las 14 pantallas del sistema quedan construidas sobre el backend real; quedan fuera de alcance la verificación end-to-end contra el backend, que nunca estuvo corriendo.

**L29.** El usuario corrigió el diseño tras verlo funcionando: "hace modales deslizables como cajora, que la pantalla de login se parezca a la de cajora, que cada registro de una tabla sea clickeable y me abra el modal deslizable de derecha a izquierda, que asi se vea el diseño". Adjuntó una captura de Cajora en tema oscuro con el detalle que faltaba: el marco de contenido tiene radio y borde propios, el sidebar no lleva borde a la par, y la columna de resumen del POS se separa con un divisor vertical a altura completa dentro del mismo marco.

**L30.** Se leyó la implementación real de Cajora en vez de reconstruirla de memoria: `SlidePanel.tsx` y `SlidePanel.module.css` (panel de 480px desde la derecha, overlay con fade, slideIn de 0.25s, header con título y cierre, body con scroll) y `Auth.module.css:102-113` (shell de borde 1px, `min-height: calc(100svh - 6rem)`, grid 0.92fr/1.08fr, sin `border-radius`). El login se reescribió a ese shell exacto.

**L31.** Pantalla en blanco en el dev server: los módulos servían 200 y el build de producción renderizaba bien, así que el defecto estaba en la sesión de Vite, que quedó inconsistente tras borrar los cuatro modales de detalle mientras el navegador los tenía en el grafo de módulos. Se reinició con `node_modules/.vite` limpio y volvió a renderizar. Verificado con captura real del navegador, no por inspección.

**L32.** El marco del shell crecía con el contenido porque usaba `min-height` en lugar de `height`, así que las esquinas inferiores redondeadas quedaban por debajo del viewport. Ahora tiene `height: calc(100dvh - 24px)` con scroll interno en `.content`, y el POS compensa el sangrado con `height: calc(100% + var(--shell-pad-y) * 2)` para no generar un desborde de 36px.

**L33.** Arranca la séptima tanda: SSE y tiempo real en el backend, guiado por `cajora-pos/backend-fastify`. Es una feature de infraestructura con decisiones acopladas entre sí (transporte, autenticación del stream, fan-out multi-proceso, ciclo de vida de la conexión y reconexión del cliente), así que primero se levanta un blueprint con evidencia del código real de Cajora y de los puntos de inserción de este backend, y recién después se escribe código.

**L34.** Blueprint de Cajora confirmado con evidencia. Su transporte es `reply.hijack()` con escritura manual sobre `reply.raw`, no un plugin: cabeceras `text/event-stream`, `no-cache`, `keep-alive` y `X-Accel-Buffering: no`, primer frame `: connected` y corazón de `: ping` cada 25 s. El fan-out usa Redis pub/sub en un canal plano `pos:sse:v1` con el `storeId` dentro del mensaje y un `Map<storeId, Set<res>>` en proceso. El cliente no usa `EventSource` sino `fetch` con `Authorization: Bearer`, así que no hay tokens en la URL. Ajusto el patrón a este backend en vez de inventar otro.

**L35.** El hub quedó verificado en dos niveles. El worker probó el contrato de transporte con un socket real: 200, cabeceras completas, `: connected` como primeros bytes, y aislamiento de sucursal con frame byte-exacto. Pero los tests mockean ioredis, así que el fan-out cross-proceso quedaba sin probar; el worker incluso asumió que no había Redis local. Sí lo hay, el contenedor en `:6381`. Lo verifiqué con el broker real: se conectó, publicó por `farmacy:sse:v1` para dos sucursales y recibió exactamente un frame para la suscripta y ninguno para la otra, con el mismo formato byte-exacto y desconexión limpia.

**L36.** Desvíos deliberados respecto de Cajora, todos registrados: el suscriptor se crea en la primera suscripción en lugar de al importar el módulo, para no abrir conexiones durante los tests; `closeSseRedis` cierra el suscriptor y delega el publisher a `closeRedis` para que haya un solo dueño; y se agregó `getSseSubscriberCount` porque el registro no es observable por escrituras.

**L37.** Defecto encontrado en la verificación end-to-end, y heredado del diseño de Cajora: el evento llegaba **dos veces**. `sseEmit` publica en Redis y además difunde localmente, y el suscriptor del mismo proceso recibe el eco de su propia publicación y vuelve a difundir. En Cajora no se nota porque su cliente invalida listas, que es idempotente. Se corrigió sellando el sobre con un `origin` por instancia y descartando en el suscriptor los mensajes propios. Verificado después sobre socket real: la mutación produce exactamente un evento.

**L38.** Estado del SSE: 35 eventos emitidos desde los doce controladores con mutación, 262 tests verdes (30 archivos), `tsc` sin diagnósticos. Verificado end-to-end con un cliente HTTP real contra Postgres y Redis reales: login, stream abierto, mutación por `POST /api/v1/categories` y recepción de `event: category.created` con el id, una sola vez.

**L39.** Anatomía de filtros de Cajora confirmada con evidencia. La barra **no es una tarjeta**: `.toolbar { display:flex; gap:8px; margin-bottom:16px }`, sin borde, sin fondo, sin radio ni padding. El buscador es un input desnudo de 40 px con `background: var(--background)`, `font-size:14px`, radio `1rem`, ícono a 12 px y sin etiqueta visible. Los filtros son controles compactos de 36 px con `padding:6px 10px`. Los filtros que no entran van detrás de un botón "Filtros" con `SlidersHorizontal` que despliega un panel inline, más un contador de 18 px y un botón "Limpiar" que solo aparece con filtros activos. Las facetas múltiples usan chips de 34 px, no checkboxes.

**L40.** Nuestras nueve pantallas con listado hacen lo contrario: envuelven buscador y selects en una tarjeta con borde dentro de un marco que ya tiene borde, usan columnas fijas por pantalla, controles de ~48 px derivados del padding, etiquetas visibles encima de cada campo y ningún botón de limpiar. El inventario directamente no tiene barra de filtros.

**L41.** Dos defectos de las primitivas detectados al aplicarlas, corregidos en la raíz en vez de parcheados por pantalla:
- `countActiveFilters` cuenta los booleanos solo cuando son `true`. Para un filtro de tres estados (Todos / Activos / Inactivos), un `false` es una selección real y desaparecía del contador y del botón Limpiar. La convención queda explícita: las pantallas pasan la presencia del filtro (`isActive !== undefined`), no el valor.
- `FilterPanel` devolvía `null` al estar cerrado, así que el `aria-controls` del botón apuntaba a un id inexistente. Ahora el contenedor siempre está en el DOM y se oculta con `hidden`, con `.panel[hidden] { display: none }` para ganarle al `display: flex`.

**L42.** Filtros cerrados: catorce archivos consumen la barra nueva, ninguna pantalla conserva la tarjeta con borde ni sus clases muertas, `tsc` sin diagnósticos y build correcto con 2552 módulos. Semántica del contador en ventas, documentada: el rango de fechas siempre tiene valor, así que se cuenta como activo solo cuando difiere de hoy; contar la presencia dejaría el botón Limpiar visible de forma permanente.
