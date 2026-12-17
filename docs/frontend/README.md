# Frontend — documentación para agentes

SPA **Vue 3 + Vite + TanStack Query Vue + Pinia + Vue Router + TypeScript** en `frontend/`. Se sirve en `:3010` en dev y por Nginx en `:80` en prod. El backend se consume siempre por `/api` al `client-gateway` (proxy de Vite en dev, proxy de Nginx en prod); `payments-ms` no se llama directo.

## Índice

| Documento                                        | Cuándo leerlo                                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------------------- |
| [ui-ux.md](./ui-ux.md)                           | Antes de crear o modificar componentes, vistas, formularios o estilos.          |
| [responsive.md](./responsive.md)                 | Antes de escribir cualquier CSS responsive o una tabla/navbar/modal/paginación. |
| [new-view-checklist.md](./new-view-checklist.md) | Al agregar una vista o módulo de administración nuevo.                          |

## Estructura

```
frontend/src/
  api/            clientes axios (baseURL /api, cookie de sesión HttpOnly y header CSRF automático) y getApiErrorMessage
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
  stores/         Pinia solo estado de cliente: auth (sesión autenticada/resuelta) y cart (carrito/UI)
  types/          interfaces y DTOs compartidos
  validations/    schemas zod/vee-validate (schemas.ts)
  views/          una vista por ruta
```

- Alias `@/` → `frontend/src`.
- `<script setup lang="ts">` en todos los SFC; estilos **scoped**.
- Sin Tailwind ni librería de UI: CSS propio con variables/colores hardcodeados del diseño actual.
- Estado de servidor con **TanStack Query Vue** (`queries/<dominio>.ts`): `useQuery`, `useInfiniteQuery`, `useMutation`, invalidación de claves y `placeholderData: keepPreviousData` en listados paginados. Pinia queda solo para estado de cliente (`auth` guarda si la sesión está autenticada/resuelta; `cart` guarda ítems y UI).
- Las vistas consumen los hooks y derivan `loading` (`isPending`/`isFetching`), `error` (con `getApiErrorMessage`) y `meta` desde la query; las mutaciones invalidan las claves afectadas y exponen `isPending` a los formularios.
- El interceptor de axios mantiene el redirect a `/login` en 401 y los toasts globales de 400/404/500; en las vistas se muestra el error de query/mutation salvo casos puntuales donde basta el toast.

## Roles y permisos en la UI

La autorización real vive en `client-gateway` (`@Roles` + `RolesGuard`); el frontend la refleja para
ocultar acciones y evitar vistas/consultas no permitidas.

| Rol        | Qué ve y puede hacer                                                                                                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Invitado   | Catálogo público y favoritos locales (`localStorage`). Puede agregar al carrito y confirmar; al iniciar sesión se conservan el carrito y el `redirect`, y los favoritos se fusionan si entra como `CUSTOMER` |
| `CUSTOMER` | Catálogo, carrito/compra, favoritos en DB, `Pedidos` propios (solo `Pagar` y `Detalles`) y `Mi perfil`                                                                                                       |
| `ADMIN`    | Catálogo sin acciones de compra ni favoritos, `Productos`, `Usuarios`, `Pedidos` de todos los clientes (`Detalles`, `Entregar`, `Cancelar`) y `Mi perfil`                                                    |

- Rutas con rol en `frontend/src/router/index.ts`: `/products` y `/users` con `meta.roles: ['ADMIN']`;
  `/favorites` con `meta.roles: ['CUSTOMER']`. Si el rol no alcanza, el guard redirige a Home.
- `useCanPurchase` (`composables/useCanPurchase.ts`) decide si se muestran acciones de compra,
  carrito y corazón de favoritos (invitados y `CUSTOMER` sí; `ADMIN` no).
- Las queries de administración (`useAdminProductsQuery`, `useUsersQuery`) reciben `enabled` según
  el rol y `UsersView` deshabilita eliminar la propia cuenta (el backend también lo impide).
- Un `403` del backend se muestra con toast global desde `api/axios.ts`.
- No crear acciones de compra para `ADMIN` ni acciones de administración para `CUSTOMER`; si se agrega
  una vista o acción nueva, restringirla también en el router/hook y en la navbar.

## Comandos

```sh
pnpm frontend:dev      # Vite en :3010 (desde la raíz del monorepo)
pnpm frontend:build    # vue-tsc && vite build (debe pasar antes de cerrar un cambio)
```

No hay lint/test propios del frontend. Para probar en móvil usar DevTools a ~390px de ancho y también escritorio.
