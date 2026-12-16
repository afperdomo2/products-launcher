# Frontend — documentación para agentes

SPA **Vue 3 + Vite + TanStack Query Vue + Pinia + Vue Router + TypeScript** en `frontend/`. Se sirve en `:3010` en dev y por Nginx en `:80` en prod. El backend se consume siempre por `/api` al `client-gateway` (proxy de Vite en dev, proxy de Nginx en prod); `payments-ms` no se llama directo.

## Índice

| Documento | Cuándo leerlo |
| --- | --- |
| [ui-ux.md](./ui-ux.md) | Antes de crear o modificar componentes, vistas, formularios o estilos. |
| [responsive.md](./responsive.md) | Antes de escribir cualquier CSS responsive o una tabla/navbar/modal/paginación. |
| [new-view-checklist.md](./new-view-checklist.md) | Al agregar una vista o módulo de administración nuevo. |

## Estructura

```
frontend/src/
  api/            clientes axios (baseURL /api, token en localStorage) y getApiErrorMessage
  components/
    ui/           componentes base reutilizables (BaseButton, BaseInput, BaseSelect,
                  BaseModal, BaseTable, BasePagination, BaseToggle, BaseBadge,
                  ToastContainer)
    common/       AppNavbar, PageHeader
    cart/         CartSidebar, ConfirmOrderModal
    products/     ProductForm, ProductTableRow
    orders/       OrderTableRow, OrderDetailsModal, PaymentModal, OrderStatusBadge
    users/        UserForm, UserTableRow
  composables/    useModal, useToast, useFilters, usePagination, useInstallPrompt
  queries/        hooks de TanStack Query Vue por dominio: queries, mutations, claves e invalidación
  queryClient.ts  QueryClient global (staleTime, gcTime, retry y reintentos de mutaciones)
  router/         rutas y guardas (setup inicial, auth)
  stores/         Pinia solo estado de cliente: auth (token de sesión) y cart (carrito/UI)
  types/          interfaces y DTOs compartidos
  validations/    schemas zod/vee-validate (schemas.ts)
  views/          una vista por ruta
```

- Alias `@/` → `frontend/src`.
- `<script setup lang="ts">` en todos los SFC; estilos **scoped**.
- Sin Tailwind ni librería de UI: CSS propio con variables/colores hardcodeados del diseño actual.
- Estado de servidor con **TanStack Query Vue** (`queries/<dominio>.ts`): `useQuery`, `useInfiniteQuery`, `useMutation`, invalidación de claves y `placeholderData: keepPreviousData` en listados paginados. Pinia queda solo para estado de cliente (`auth` guarda el token; `cart` guarda ítems y UI).
- Las vistas consumen los hooks y derivan `loading` (`isPending`/`isFetching`), `error` (con `getApiErrorMessage`) y `meta` desde la query; las mutaciones invalidan las claves afectadas y exponen `isPending` a los formularios.
- El interceptor de axios mantiene el redirect a `/login` en 401 y los toasts globales de 400/404/500; en las vistas se muestra el error de query/mutation salvo casos puntuales donde basta el toast.

## Comandos

```sh
pnpm frontend:dev      # Vite en :3010 (desde la raíz del monorepo)
pnpm frontend:build    # vue-tsc && vite build (debe pasar antes de cerrar un cambio)
```

No hay lint/test propios del frontend. Para probar en móvil usar DevTools a ~390px de ancho y también escritorio.
