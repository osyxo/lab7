import { randomUUID } from 'node:crypto';
import { rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { HttpError } from './errors.js';

const MAX_PHOTO_MB = 5;

// Файл спочатку потрапляє в оперативну пам'ять: на диск пишемо лише перевірене фото.
const parseMultipart = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_MB * 1024 * 1024, files: 1 },
}).single('photo');

// Розбирає multipart/form-data: текстові поля кладе в req.body, файл - у req.file.
export function uploadPhoto(req, res, next) {
  parseMultipart(req, res, (err) => {
    if (!err) {
      next();
    } else if (err.code === 'LIMIT_FILE_SIZE') {
      next(new HttpError(413, `Фото не може бути більшим за ${MAX_PHOTO_MB} МБ`));
    } else {
      next(new HttpError(400, 'Некоректне тіло multipart/form-data. Файл передається в полі photo'));
    }
  });
}

// Визначає тип за першими байтами файлу. Назві та Content-Type від клієнта не довіряємо.
function detectExtension(buffer) {
  const hex = buffer.toString('hex', 0, 12);
  if (hex.startsWith('ffd8ff')) return '.jpg';
  if (hex.startsWith('89504e470d0a1a0a')) return '.png';
  if (hex.startsWith('474946383761') || hex.startsWith('474946383961')) return '.gif';
  if (hex.startsWith('52494646') && hex.endsWith('57454250')) return '.webp';
  return null;
}

// Перевіряє фото, записує його на диск і повертає ім'я створеного файлу.
export async function savePhoto(photosDir, file) {
  const extension = detectExtension(file.buffer);
  if (!extension) {
    throw new HttpError(400, 'Файл не є зображенням JPEG, PNG, GIF або WebP');
  }
  const fileName = randomUUID() + extension;
  await writeFile(path.join(photosDir, fileName), file.buffer);
  return fileName;
}

// Якщо файл не видалився, операція з річчю все одно успішна, тому лише пишемо в журнал.
export async function deletePhoto(photosDir, fileName) {
  if (!fileName) return;
  try {
    await rm(path.join(photosDir, fileName), { force: true });
  } catch (err) {
    console.error(`Не вдалося видалити файл ${fileName}:`, err.message);
  }
}
