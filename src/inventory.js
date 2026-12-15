import { pool } from './db.js';

// Усі SQL-запити сервісу. Значення передаються окремо від тексту запиту ($1, $2...),
// тому дані клієнта не можуть стати частиною SQL-команди.

export async function getAllItems() {
  const result = await pool.query('SELECT * FROM inventory ORDER BY id');
  return result.rows;
}

// Повертає рядок таблиці або undefined, якщо такої речі немає.
export async function getItem(id) {
  const result = await pool.query('SELECT * FROM inventory WHERE id = $1', [id]);
  return result.rows[0];
}

export async function createItem({ name, description, photo }) {
  const result = await pool.query(
    'INSERT INTO inventory (name, description, photo) VALUES ($1, $2, $3) RETURNING *',
    [name, description, photo],
  );
  return result.rows[0];
}

// COALESCE бере перше значення, яке не NULL: непередане поле лишається старим.
export async function updateItem(id, { name, description }) {
  const result = await pool.query(
    `UPDATE inventory
     SET name = COALESCE($2, name), description = COALESCE($3, description)
     WHERE id = $1
     RETURNING *`,
    [id, name, description],
  );
  return result.rows[0];
}

// Крім оновленого рядка, повертає old_photo - ім'я попереднього файлу.
// FOR UPDATE блокує рядок, щоб дві одночасні заміни не загубили старий файл.
export async function setItemPhoto(id, photo) {
  const result = await pool.query(
    `UPDATE inventory
     SET photo = $2
     FROM (SELECT id, photo AS old_photo FROM inventory WHERE id = $1 FOR UPDATE) AS old
     WHERE inventory.id = old.id
     RETURNING inventory.*, old.old_photo`,
    [id, photo],
  );
  return result.rows[0];
}

export async function deleteItem(id) {
  const result = await pool.query('DELETE FROM inventory WHERE id = $1 RETURNING *', [id]);
  return result.rows[0];
}

// Перетворює рядок таблиці на відповідь API: замість імені файлу - посилання на фото.
export function toItem(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    photoUrl: row.photo ? `/inventory/${row.id}/photo` : null,
  };
}
