#!/usr/bin/env node
/**
 * Ejecuta en paralelo los servicios de desarrollo (NestJS + Vite) con prefijo
 * por servicio y propagación de señales.
 *
 * Uso:
 *   pnpm dev                       # todos los servicios + frontend
 *   pnpm dev client-gateway auth-ms frontend
 *   pnpm dev gateway payments web  # aliases cortos
 *
 * Requiere la infraestructura local levantada: `pnpm infra:up` (o `make infra-up`).
 */
import { spawn } from 'node:child_process';

const SCRIPTS = {
  'client-gateway': 'start:dev:client-gateway',
  'auth-ms': 'start:dev:auth-ms',
  'products-ms': 'start:dev:products-ms',
  'orders-ms': 'start:dev:orders-ms',
  'payments-ms': 'start:dev:payments-ms',
  frontend: 'frontend:dev',
};

const ALIASES = {
  gateway: 'client-gateway',
  auth: 'auth-ms',
  products: 'products-ms',
  orders: 'orders-ms',
  payments: 'payments-ms',
  web: 'frontend',
};

const COLORS = [36, 35, 32, 33, 34, 31];
const args = process.argv.slice(2);
const names = (args.length ? args : Object.keys(SCRIPTS)).map(
  (name) => ALIASES[name] ?? name,
);

const unknown = names.filter((name) => !(name in SCRIPTS));
if (unknown.length > 0) {
  console.error(`Servicios desconocidos: ${unknown.join(', ')}`);
  console.error(`Disponibles: ${Object.keys(SCRIPTS).join(', ')}`);
  console.error(`Aliases: ${Object.keys(ALIASES).join(', ')}`);
  process.exit(1);
}

const uniqueNames = [...new Set(names)];
const children = new Map();
let shuttingDown = false;

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children.values()) {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGINT');
    }
  }

  const timeout = setTimeout(() => {
    for (const child of children.values()) {
      if (child.exitCode === null && child.signalCode === null) {
        child.kill('SIGKILL');
      }
    }
    process.exit(code);
  }, 3000);
  timeout.unref();

  Promise.all(
    [...children.values()].map(
      (child) =>
        new Promise((resolve) => {
          if (child.exitCode !== null || child.signalCode !== null) {
            resolve();
          } else {
            child.once('exit', resolve);
          }
        }),
    ),
  ).then(() => process.exit(code));
}

function pipeLines(stream, output, prefix) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      output.write(`${prefix}${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer) output.write(`${prefix}${buffer}\n`);
  });
}

for (const [index, name] of uniqueNames.entries()) {
  const color = COLORS[index % COLORS.length];
  const prefix = `\x1b[${color}m[${name}]\x1b[0m `;
  const child = spawn('pnpm', ['run', SCRIPTS[name]], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: process.env,
  });

  children.set(name, child);
  pipeLines(child.stdout, process.stdout, prefix);
  pipeLines(child.stderr, process.stderr, prefix);

  child.on('error', (error) => {
    console.error(`${prefix}no se pudo iniciar: ${error.message}`);
    shutdown(1);
  });

  child.on('exit', (code, signal) => {
    if (shuttingDown) return;
    children.delete(name);

    if (code !== 0) {
      console.error(
        `${prefix}terminó (code=${code ?? 'null'}, signal=${signal ?? 'null'})`,
      );
      shutdown(code ?? 1);
      return;
    }

    if (children.size === 0) process.exit(0);
  });
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
