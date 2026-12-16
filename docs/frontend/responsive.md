# Responsive — patrones y breakpoints

Objetivo: la app debe ser usable en **390px** (móvil típico) sin scroll horizontal, y mantener el diseño de escritorio intacto. Los estilos responsive de cada componente van en su bloque `<style scoped>` con media queries; no hay archivo CSS global de utilidades.

## Breakpoints usados

| Breakpoint | Uso |
| --- | --- |
| `max-width: 768px` | Tablas → tarjetas (`BaseTable`), navbar hamburguesa, forms (`font-size: 16px`), acciones de fila con wrap. |
| `max-width: 640px` | Paginación compacta, modales casi full-screen, toasts full-width, `PageHeader`/padding de vistas, `BaseButton` táctil. |
| `max-width: 480px` | Formularios a una columna y botones de acción apilados a ancho completo. |
| `max-width: 420px` | Ajustes finos (p. ej. Home). |

Usar el breakpoint más cercano al patrón existente; no inventar valores nuevos sin necesidad.

## Tablas → tarjetas en móvil (crítico)

`BaseTable.vue` en ≤768px oculta el `thead` y convierte cada `tr` en una tarjeta. **Esto depende de que cada `<td>` de la fila tenga `data-label`**:

```html
<td class="product-table-row__id" data-label="ID">...</td>
<td class="product-table-row__price" data-label="Precio">...</td>
```

La etiqueta se muestra con `td[data-label]::before { content: attr(data-label) }`. Si falta `data-label`, la celda no entra en el layout de tarjeta y se rompe la vista móvil. En `BaseTable.vue` el selector debe ser `:deep(tr)` / `:deep(td[data-label])` porque el slot de filas no hereda el scope del padre (bug ya corregido, no volver a `<style>` sin `:deep`).

- El contenedor de la tabla en móvil deja de tener `box-shadow`/`overflow: hidden`.
- Celdas que se quieren ocultar en móvil se ocultan con regla específica (p. ej. ID de producto).
- La celda `Acciones` recibe `flex-wrap: wrap`, alineación a la derecha, y su label ocupa toda la fila (`data-label="Acciones"`).
- Textos largos (emails, nombres) con `overflow-wrap: anywhere`.
- `table-layout: fixed` en desktop: los anchos de columna vienen de `columns[].width`. Verificar que un UUID corto de 8 caracteres entre en ~100–110px (no usar anchos de 50px).

## Navegación

`AppNavbar.vue` en ≤768px muestra botón hamburguesa y menú desplegable con usuario y logout dentro del panel; en desktop los links están inline y el usuario/logout a la derecha. Al agregar un ítem al menú, va en el `<nav>` junto a los demás (sirve para ambos modos).

## Paginación (estilo gymflow)

`BasePagination.vue`:
- **Desktop**: `[Anterior] [páginas…] [Siguiente]`, hasta 5 páginas visibles.
- **≤640px**: oculta números y etiquetas de texto; muestra botones cuadrados de icono `«` primera, `‹` anterior, texto `Página X de Y`, `›` siguiente y `»` última. `flex-wrap: nowrap`; debe caber en 320px.
- En vistas nuevas usar siempre `BasePagination` conectado a `meta.page` / `meta.totalPages`.

## Modales y overlays

- `BaseModal` en ≤640px: ocupa casi todo el viewport (márgenes mínimos, `max-height` con scroll interno del body). Los formularios dentro deben verse sin zoom ni cortes.
- `CartSidebar` full-width en móvil; `ConfirmOrderModal`, `PaymentModal`, `OrderDetailsModal` adaptados a ≤480/640px.
- **Toasts**: `ToastContainer` full-width en ≤640px.
- **Inputs**: todo input/select/textarea debe tener `font-size: 1rem` (16px) en ≤768px para evitar el zoom automático de iOS. Ya está en `BaseInput`, `BaseSelect`, `ProductForm`, `UserForm`; repetilo si creás un form con `<input>` propio.

## Vistas

- Padding de página: `2rem` desktop → `1rem` en ≤640px (patrón en `ProductsView`, `OrdersView`, `UsersView`).
- `PageHeader` apila título y acciones en ≤640px; las acciones del header pasan a ocupar el ancho disponible (`flex: 1 1 auto`).
- Layouts de grilla (p. ej. `form-row` de dos columnas) pasan a una columna en ≤480px.
- No introducir scroll horizontal: `body` ya tiene `overflow-x: hidden`, pero la causa raíz (tabla, texto largo, modal) debe corregirse igual.

## Cómo verificar

1. `pnpm frontend:build`.
2. Con `pnpm frontend:dev`, abrir en DevTools responsive a **390×844** cada vista tocada (`/`, `/products`, `/orders`, `/users`, login/register/setup) y confirmar que no hay scroll horizontal (`document.documentElement.scrollWidth <= window.innerWidth`).
3. Probar modales (crear/editar), menú hamburguesa, paginación con varias páginas y toasts.
4. Revisar también escritorio (≥1280px) para confirmar que no se alteró el layout.
