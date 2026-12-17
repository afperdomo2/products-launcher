# 0011 — `payments-ms` solo NATS y `client-gateway` como único ingreso HTTP

- **Estado:** Aceptada
- **Fecha:** 2026-12-16

## Contexto

`payments-ms` exponía HTTP propio con CORS abierto y sin autenticación, y el browser lo llamaba
directo con `VITE_PAYMENTS_URL` (build-time). Eso dejaba endpoints de pagos y de administración de
webhooks abiertos, duplicaba el cliente HTTP del frontend y obligaba a otro ingress público en AWS.
El webhook de PayPal sí necesita una URL pública HTTPS alcanzable desde internet.

## Decisión

Todo el tráfico HTTP entra por `client-gateway`, incluido el webhook de PayPal en
`POST /api/payments/payment-notification` (`@Public()`), que el gateway reenvía por NATS a
`payments-ms`. `payments-ms` pasa a ser un microservicio NATS puro (`createMicroservice`, sin HTTP,
CORS ni Swagger propio) con los patrones `payments.createOrder`, `payments.captureOrder`,
`payments.paymentNotification`, `payments.createWebhook`, `payments.getWebhooks` y
`payments.deleteWebhook`, además del `create.order` que usa `orders-ms`.

`POST /api/payments/create-order` y `/api/payments/webhooks` requieren sesión; `GET
/api/payments/complete-order` queda `@Public()` porque el retorno de PayPal puede ocurrir sin token
vigente. `BASE_URL` de `payments-ms` apunta a la URL pública HTTPS del gateway terminada en `/api`.
Se elimina `VITE_PAYMENTS_URL` del frontend y el `ARG` correspondiente del `Dockerfile.prod`.

## Consecuencias

- Un solo servicio público (`client-gateway`, más el frontend) y `payments-ms` privado en AWS.
- El frontend usa el mismo axios `/api` (401, toasts y manejo de errores centralizados).
- Los errores de `payments-ms` viajan como `RpcException({ statusCode, message })` para conservar
  códigos como `422` cuando la orden ya fue capturada.
- Cambia la URL registrada en PayPal: hay que borrar/recrear la suscripción de webhook al desplegar.
- Este ADR reemplaza a [0006](0006-payments-ms-hibrido-rest-y-nats.md).
