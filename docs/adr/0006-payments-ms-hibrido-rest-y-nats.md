# 0006 — `payments-ms` híbrido REST + NATS con llamado directo del browser

- **Estado:** Reemplazada por [0011](0011-payments-ms-solo-nats-y-gateway-unico-http.md)
- **Fecha:** 2026-12-16

## Contexto

El pago con PayPal requiere endpoints HTTP propios: el browser crea/captura la orden de pago y PayPal
envía un webhook a una URL pública. A la vez, `orders-ms` necesita pedir la creación de la orden de
pago desde el flujo de compra por NATS.

## Decisión

`payments-ms` es una app híbrida: expone HTTP (`:3003` en host, `:3000` en contenedor, Swagger
`/api/docs`, CORS habilitado) y además escucha NATS (`create.order`). El frontend lo llama directo
usando `VITE_PAYMENTS_URL`; `orders-ms` le pide la orden de pago por NATS. El webhook de PayPal llega
a `POST /api/payments/payment-notification` usando `BASE_URL` (pública HTTPS terminada en `/api`), y
al confirmarse el pago `payments-ms` emite `payment.created` hacia `orders-ms`.

## Consecuencias

- `payments-ms` tiene superficie pública y su propio dominio/URL en producción, fuera del gateway.
- En local el webhook exige un túnel (ngrok u similar) para que PayPal alcance `BASE_URL`.
- `VITE_PAYMENTS_URL` se embebe al compilar el frontend: cambiarla obliga a rebuild.
- La orden se marca pagada por evento NATS sin garantía de entrega; si `orders-ms` no está
  escuchando, el pago queda registrado en PayPal pero la orden sigue `PENDING` (ver `RUNBOOK.md`).
