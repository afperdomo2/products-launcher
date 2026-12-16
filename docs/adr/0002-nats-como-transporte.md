# 0002 — NATS como transporte entre microservicios

- **Estado:** Aceptada
- **Fecha:** 2026-12-16

## Contexto

Solo el gateway y pagos necesitan exponer HTTP. Los servicios de auth, productos y órdenes deben
comunicarse entre sí y reaccionar a eventos de pago sin acoplarse por HTTP síncrono.

## Decisión

Usar NATS como bus de mensajes con el transporte de microservicios de NestJS. `libs/nats` expone
`NatsModule` con `Services.NATS_SERVICE` y la URL se toma de `NATS_SERVERS`. Las requests usan
patrones por servicio (objetos `{ cmd }` en productos, strings en auth/orders, `'create.order'` en
pagos) y el evento `payment.created` notifica a `orders-ms` que una orden fue pagada.

## Consecuencias

- `auth-ms`, `products-ms` y `orders-ms` no hacen `listen` HTTP; sumar un servicio es sumar un
  cliente NATS y registrar sus patrones.
- Los patrones no son uniformes; hay que respetar el contrato de cada servicio y documentarlo.
- NATS core no persiste mensajes ni ofrece reintentos/DLQ: un evento perdido (por ejemplo,
  `payment.created` con `orders-ms` caído) deja la orden en `PENDING`. Ver `RUNBOOK.md`.
- Requiere NATS arriba en todos los entornos; el monitor `:8222` ayuda al diagnóstico local.
