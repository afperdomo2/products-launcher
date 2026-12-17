# Checklist — nueva vista o módulo de administración

Seguir este orden al crear una vista tipo listado (referencias: `UsersView`, `ProductsView`, `OrdersView`).

## 1. Datos y contrato

- [ ] Tipos/DTOs en `frontend/src/types/index.ts` (entidades, payloads, `PaginatedResponse<T>`).
- [ ] Cliente en `frontend/src/api/<dominio>.ts` usando el cliente axios común (`baseURL /api`, cookie de sesión HttpOnly y header CSRF automático).
- [ ] Hooks de TanStack Query Vue en `frontend/src/queries/<dominio>.ts`: claves, `useXQuery(page, limit)` con `keepPreviousData`, mutations con `invalidateQueries` y errores legibles con `getApiErrorMessage`. Pinia solo si hay estado de cliente (UI/filtros persistentes/carrito).
- [ ] Schema zod/vee-validate en `frontend/src/validations/schemas.ts` (`xSchema` y `updateXSchema`).

## 2. Ruta y navegación

- [ ] Ruta en `frontend/src/router/index.ts` (lazy import `() => import('@/views/XView.vue')`); si es pública, `meta: { public: true }`.
- [ ] Link en `AppNavbar.vue` (funciona en desktop y menú hamburguesa móvil).

## 3. Componentes

- [ ] Fila `<X>TableRow.vue` en `components/<dominio>/` con **cada `<td>` con `data-label`**.
- [ ] IDs UUID mostrados como prefijo de 8 caracteres + `:title="id"` + monoespaciado + ellipsis/no wrap.
- [ ] Formulario `<X>Form.vue>` con vee-validate + zod, prop `loading`, `emit('submit' | 'cancel')`, inputs 16px en ≤768px y botones apilados en ≤480px.
- [ ] Confirmación con `window.confirm` antes de eliminar.

## 4. Vista

- [ ] `PageHeader` con refrescar + botón primario "Nuevo ...".
- [ ] `error-banner` si la query está en error (`isError`) con `getApiErrorMessage`.
- [ ] `BaseModal` para crear/editar usando `useModal<T>()` y `:loading` de la mutation correspondiente (`isPending`).
- [ ] Bloque `.loading` solo en la carga inicial (`isPending && !items.length`).
- [ ] `BaseTable` con `columns` (`key`, `label`, `width`, `align`) y slot `#empty`.
- [ ] `BasePagination` conectada a `meta.page` / `meta.totalPages` de la query con handlers prev/next/page (o `usePagination` como en `OrdersView`).
- [ ] Estilos de `.page` con `padding: 1rem` en ≤640px y header actions adaptadas.

## 5. Verificación

- [ ] `pnpm frontend:build` pasa sin errores de `vue-tsc`.
- [ ] En 390px: no hay scroll horizontal, las filas se ven como tarjetas con etiquetas, modal usable, paginación compacta con "Página X de Y", menú hamburguesa abre/cierra.
- [ ] En escritorio: tabla, columnas y paginación se ven como en las vistas existentes.
- [ ] Probar crear, editar, eliminar y cambiar página (estado vacío, error y loading).
