import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { InvalidArgumentError, program } from 'commander';
import { createApp } from './src/app.js';
import { pool } from './src/db.js';

function parsePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new InvalidArgumentError('Порт має бути цілим числом від 1 до 65535.');
  }
  return port;
}

program
  .name('inventory-service')
  .description('Сервіс інвентаризації')
  .helpOption('--help', 'показати довідку')
  .requiredOption('-h, --host <host>', 'адреса сервера')
  .requiredOption('-p, --port <port>', 'порт сервера', parsePort)
  .requiredOption('-d, --photos-dir <path>', 'директорія для файлів фото')
  .parse();

const { host, port, photosDir } = program.opts();
const photosPath = path.resolve(photosDir);

try {
  await mkdir(photosPath, { recursive: true });
  await pool.query('SELECT 1');
} catch (err) {
  console.error('Не вдалося запустити сервер:', err.message || err.code);
  process.exit(1);
}

createApp(photosPath).listen(port, host, (err) => {
  if (err) {
    console.error('Не вдалося зайняти адресу:', err.message);
    process.exit(1);
  }
  console.log(`Сервер працює: http://${host}:${port}`);
  console.log(`Директорія фото: ${photosPath}`);
});
