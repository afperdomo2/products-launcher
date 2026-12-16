# Frontend — documentación para agentes

SPA **Vue 3 + Vite + Pinia + Vue Router + TypeScript** en `frontend/`. Se sirve en `:3010` en dev y por Nginx en `:80` en prod. El backend se consume siempre por `/api` al `client-gateway` (proxy de Vite en dev, proxy de Nginx en prod); `payments-ms` no se llama directo.

## Índice

| Documento | Cuándo leerlo |
| --- | --- |
| [ui-ux.md](./ui-ux.md) | Antes de crear o modificar componentes, vistas, formularios o estilos. |
| [responsive.md](./responsive.md) | Antes de escribir cualquier CSS responsive o una tabla/navbar/modal/paginación. |
| [new-view-checklist.md](./new-view-checklist.md) | Al agregar una vista o módulo de administración nuevo. |

## Estructura

```
frontend/src/
  api/            clientes axios (baseURL /api, token en localStorage); uno por dominio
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
  router/         rutas y guardas (setup inicial, auth)
  stores/         Pinia: auth, cart, orders, products, productsAdmin, usersAdmin
  types/          interfaces y DTOs compartidos
  validations/    schemas zod/vee-validate (schemas.ts)
  views/          una vista por ruta
```

- Alias `@/` → `frontend/src`.
- `<script setup lang="ts">` en todos los SFC; estilos **scoped**.
- Sin Tailwind ni librería de UI: CSS propio con variables/colores hardcodeados del diseño actual.
- Lógica de datos en stores Pinia; las vistas orquestan stores, modales (`useModal`) y toasts (`useToast`).
- Los errores de API los maneja el interceptor de axios; en las vistas se evita duplicar el toast de error salvo casos puntuales.

## Comandos

```sh
pnpm frontend:dev      # Vite en :3010 (desde la raíz del monorepo)
pnpm frontend:build    # vue-tsc && vite build (debe pasar antes de cerrar un cambio)
```

No hay lint/test propios del frontend. Para probar en móvil usar DevTools a ~390px de ancho y también escritorio.
