import { HttpError } from './errors.js';

const MAX_ID = 2147483647; // найбільше значення типу INTEGER у PostgreSQL

export function parseId(value) {
  const isNumber = typeof value === 'string' && /^\d+$/.test(value);
  const id = Number(value);
  if (!isNumber || id < 1 || id > MAX_ID) {
    throw new HttpError(400, 'Ідентифікатор має бути цілим додатним числом');
  }
  return id;
}

// \0 (нульовий символ) PostgreSQL не може зберегти в тексті.
function isText(value) {
  return typeof value === 'string' && !value.includes('\0');
}

export function parseName(value) {
  if (!isText(value) || value.trim() === '') {
    throw new HttpError(400, "Назва обов'язкова і не може бути порожньою");
  }
  const name = value.trim();
  if (name.length > 100) {
    throw new HttpError(400, 'Назва не може бути довшою за 100 символів');
  }
  return name;
}

export function parseDescription(value) {
  if (!isText(value)) {
    throw new HttpError(400, 'Опис має бути рядком');
  }
  const description = value.trim();
  if (description.length > 1000) {
    throw new HttpError(400, 'Опис не може бути довшим за 1000 символів');
  }
  return description;
}

// Тіло PATCH: лише name і description, щонайменше одне з них.
export function parseChanges(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, "Тіло запиту має бути JSON-об'єктом");
  }

  const changes = {};
  for (const [field, value] of Object.entries(body)) {
    if (field === 'name') {
      changes.name = parseName(value);
    } else if (field === 'description') {
      changes.description = parseDescription(value);
    } else {
      throw new HttpError(400, `Поле "${field}" не можна змінити`);
    }
  }

  if (Object.keys(changes).length === 0) {
    throw new HttpError(400, 'Передайте name або description');
  }
  return changes;
}
