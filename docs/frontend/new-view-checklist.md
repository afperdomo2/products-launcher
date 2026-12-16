# Checklist — nueva vista o módulo de administración

Seguir este orden al crear una vista tipo listado (referencias: `UsersView`, `ProductsView`, `OrdersView`).

## 1. Datos y contrato

- [ ] Tipos/DTOs en `frontend/src/types/index.ts` (entidades, payloads, `PaginatedResponse<T>`).
- [ ] Cliente en `frontend/src/api/<dominio>.ts` usando el cliente axios común (`baseURL /api`, token `localStorage`).
- [ ] Store Pinia en `frontend/src/stores/<dominio>.ts` con `items`, `meta`, `loading`, `error` y acciones `fetchAll(page, limit)`, `create`, `update`, `remove`. Errores mapeados a `error` desde `err.response?.data?.message`.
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
- [ ] `error-banner` si `store.error`.
- [ ] `BaseModal` para crear/editar usando `useModal<T>()`.
- [ ] Bloque `.loading` solo en la carga inicial (`loading && !items.length`).
- [ ] `BaseTable` con `columns` (`key`, `label`, `width`, `align`) y slot `#empty`.
- [ ] `BasePagination` conectada a `meta.page` / `meta.totalPages` con handlers prev/next/page (o `usePagination` como en `OrdersView`).
- [ ] Estilos de `.page` con `padding: 1rem` en ≤640px y header actions adaptadas.

## 5. Verificación

- [ ] `pnpm frontend:build` pasa sin errores de `vue-tsc`.
- [ ] En 390px: no hay scroll horizontal, las filas se ven como tarjetas con etiquetas, modal usable, paginación compacta con "Página X de Y", menú hamburguesa abre/cierra.
- [ ] En escritorio: tabla, columnas y paginación se ven como en las vistas existentes.
- [ ] Probar crear, editar, eliminar y cambiar página (estado vacío, error y loading).
