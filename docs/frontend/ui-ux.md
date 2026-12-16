# UI/UX — convenciones

## Principios

- Interfaz en **español** (labels, mensajes, confirmaciones, toasts).
- Componentes base en `frontend/src/components/ui/`; no reinventar botones, inputs, modales, tablas, paginación, toggle, badge ni toasts en una vista.
- Estilos **scoped** por componente. Lo global vive en `frontend/src/App.vue` (`box-sizing`, tipografía, `overflow-x: hidden`, `min-height: 100dvh`).
- Sin frameworks CSS (ni Tailwind ni PrimeVue/DataTables). Todo con CSS plano y media queries.
- Iconos con `@tabler/icons-vue` (`IconPlus`, `IconRefresh`, `IconPencil`, `IconTrash`, etc.) o SVG inline en componentes UI.

## Paleta y tipografía (referencia)

| Uso | Color |
| --- | --- |
| Texto principal / marca / botón primary | `#1a1a2e` (hover `#16213e`) |
| Texto secundario | `#334155`, `#475569` |
| Texto muted | `#64748b`, `#94a3b8` |
| Fondo app | `#f8fafc`; tarjetas `#fff` |
| Bordes | `#e2e8f0` (fuertes `#cbd5e1`) |
| Éxito / precio | `#059669` |
| Error | `#e53e3e` (fondo banner `#fef2f2`, borde `#fecaca`, texto `#dc2626`) |
| Radios | 6px controles, 8–10px contenedores, 12px tarjetas móviles |
| Tipografía | `DM Sans`; inputs `0.9375rem` (16px en móvil) |

## Componentes base

- **BaseButton**: variantes `primary | secondary | danger | warning | ghost`, tamaños `sm | md | lg`, slot `#icon`. En ≤640px aumenta el área táctil.
- **BaseInput / BaseSelect**: label, error, hint, required; muestran borde y mensaje de error.
- **BaseModal**: `v-model`, `title`, `size: sm | md | lg`, `@close`, backdrop clickeable (desactivable con `closeOnBackdrop=false`). En ≤640px ocupa casi toda la pantalla.
- **BaseTable**: recibe `columns` (`key`, `label`, `sortable`, `width`, `align`) e `items`; el slot default renderiza las filas; slot `#empty` para el estado vacío. **Cada `td` de la fila debe tener `data-label="NombreColumna"`** (ver [responsive.md](./responsive.md)).
- **BasePagination**: `currentPage`, `lastPage`, `maxVisible` (default 5); emite `prev`, `next`, `page`. Ya incluye el modo compacto móvil.
- **BaseToggle**, **BaseBadge**, **ToastContainer**: usar tal cual.
- **PageHeader**: título, subtítulo y slot `#actions` (botón refrescar + botón primario de crear).
- **AppNavbar**: navegación principal y menú hamburguesa móvil. Al agregar una ruta de primer nivel, sumar el `router-link` acá.

## Formularios

- Validación con **vee-validate + zod** (`toTypedSchema`), schemas en `frontend/src/validations/schemas.ts` (`productSchema`, `updateProductSchema`, `userSchema`, `updateUserSchema`).
- Validar al submit y mostrar error tras `blur` (`*Touched`); no mostrar errores antes de interactuar.
- Formularios de modal reciben prop `loading` y deshabilitan el submit mostrando `Guardando...`.
- En móvil los inputs deben tener `font-size: 16px` para evitar zoom automático en iOS.
- Las acciones del formulario (`Cancelar` / `Guardar`) van alineadas a la derecha en desktop y apiladas a ancho completo en ≤480px (ver `ProductForm.vue` / `UserForm.vue`).

## Estados y feedback

- **Cargando**: `v-if="isPending && !items.length"` con bloque `.loading` (“Cargando ...”); no tapar la lista ya cargada durante refrescos/paginación.
- **Vacío**: slot `#empty` de `BaseTable` (“No hay productos/usuarios”).
- **Error**: banner `.error-banner` arriba de la tabla con el mensaje de la query/mutation (`getApiErrorMessage`).
- **Confirmaciones destructivas**: `window.confirm(...)` con texto en español antes de eliminar/cancelar.
- **Éxito/error de acciones**: `useToast()` (`toast.success(...)`, `toast.error(...)`).
- **Modales**: `useModal<T>()` → `isOpen`, `data`, `open()`, `openWith(item)`, `close()`.

## Tablas de administración: patrón

Cada listado (`ProductsView`, `OrdersView`, `UsersView`) sigue el mismo patrón:

1. `PageHeader` con refrescar + crear.
2. `error-banner`.
3. `BaseModal` para crear y editar.
4. Estado `.loading` inicial.
5. `BaseTable` con `columns` y un componente `*TableRow.vue` por dominio.
6. `BasePagination` conectada a `meta` de la query.

- **IDs UUID**: nunca mostrar el UUID completo en la tabla. Mostrar prefijo de 8 caracteres (monoespaciado, `:title` con el UUID completo, `text-overflow: ellipsis`, `white-space: nowrap`). Referencias: `ProductTableRow.vue`, `OrderTableRow.vue`.
- Columnas de acciones con ancho fijo y botones `size="sm"` con icono.
- Fechas formateadas con `toLocaleDateString('es')` / `'es-ES'`.

## Accesibilidad

- Botones solo-icono con `aria-label` (p. ej. paginación, refrescar, cerrar modal, carrito).
- Botón de página activa con `aria-current="page"`.
- Imágenes informativas con `alt`; decorativas con `alt=""`.
