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
