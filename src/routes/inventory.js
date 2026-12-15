import express, { Router } from 'express';
import { HttpError, methodNotAllowed, requireType } from '../errors.js';
import { deleteItem, getAllItems, getItem, setItemPhoto, toItem, updateItem } from '../inventory.js';
import { deletePhoto, savePhoto, uploadPhoto } from '../photos.js';
import { parseChanges, parseId } from '../validation.js';

function itemNotFound(id) {
  return new HttpError(404, `Річ з id ${id} не знайдено`);
}

export function createInventoryRouter(photosDir) {
  const router = Router();

  /**
   * @openapi
   * /inventory:
   *   get:
   *     tags: [Речі]
   *     summary: Перелік усіх речей
   *     responses:
   *       200:
   *         description: Масив речей (порожній, якщо речей немає)
   *         content:
   *           application/json:
   *             schema:
   *               type: array
   *               items: { $ref: '#/components/schemas/Item' }
   *       405: { $ref: '#/components/responses/MethodNotAllowed' }
   *       500: { $ref: '#/components/responses/ServerError' }
   */
  router.get('/inventory', async (req, res) => {
    const rows = await getAllItems();
    res.json(rows.map(toItem));
  });
  router.all('/inventory', methodNotAllowed('GET, HEAD'));

  /**
   * @openapi
   * /inventory/{id}:
   *   get:
   *     tags: [Речі]
   *     summary: Одна річ
   *     parameters: [{ $ref: '#/components/parameters/ItemId' }]
   *     responses:
   *       200:
   *         description: Інформація про річ
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/Item' }
   *       400: { $ref: '#/components/responses/BadRequest' }
   *       404: { $ref: '#/components/responses/NotFound' }
   *       405: { $ref: '#/components/responses/MethodNotAllowed' }
   *       500: { $ref: '#/components/responses/ServerError' }
   */
  router.get('/inventory/:id', async (req, res) => {
    const id = parseId(req.params.id);
    const row = await getItem(id);
    if (!row) throw itemNotFound(id);
    res.json(toItem(row));
  });

  /**
   * @openapi
   * /inventory/{id}:
   *   patch:
   *     tags: [Речі]
   *     summary: Змінити назву та/або опис
   *     parameters: [{ $ref: '#/components/parameters/ItemId' }]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             minProperties: 1
   *             additionalProperties: false
   *             properties:
   *               name: { type: string, minLength: 1, maxLength: 100, example: Проєктор }
   *               description: { type: string, maxLength: 1000, example: Аудиторія 302 }
   *     responses:
   *       200:
   *         description: Оновлена річ
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/Item' }
   *       400: { $ref: '#/components/responses/BadRequest' }
   *       404: { $ref: '#/components/responses/NotFound' }
   *       405: { $ref: '#/components/responses/MethodNotAllowed' }
   *       413: { $ref: '#/components/responses/TooLarge' }
   *       415: { $ref: '#/components/responses/UnsupportedType' }
   *       500: { $ref: '#/components/responses/ServerError' }
   */
  router.patch(
    '/inventory/:id',
    requireType('application/json'),
    express.json({ limit: '100kb' }),
    async (req, res) => {
      const id = parseId(req.params.id);
      const changes = parseChanges(req.body);
      const row = await updateItem(id, changes);
      if (!row) throw itemNotFound(id);
      res.json(toItem(row));
    },
  );
  router.all('/inventory/:id', methodNotAllowed('GET, HEAD, PATCH'));

  /**
   * @openapi
   * /inventory/{id}/photo:
   *   get:
   *     tags: [Фото]
   *     summary: Фото речі
   *     parameters: [{ $ref: '#/components/parameters/ItemId' }]
   *     responses:
   *       200:
   *         description: Зображення
   *         content:
   *           image/jpeg: { schema: { type: string, format: binary } }
   *           image/png: { schema: { type: string, format: binary } }
   *           image/gif: { schema: { type: string, format: binary } }
   *           image/webp: { schema: { type: string, format: binary } }
   *       400: { $ref: '#/components/responses/BadRequest' }
   *       404: { $ref: '#/components/responses/NotFound' }
   *       405: { $ref: '#/components/responses/MethodNotAllowed' }
   *       500: { $ref: '#/components/responses/ServerError' }
   */
  router.get('/inventory/:id/photo', async (req, res) => {
    const id = parseId(req.params.id);
    const row = await getItem(id);
    if (!row) throw itemNotFound(id);
    if (!row.photo) throw new HttpError(404, `Річ з id ${id} не має фото`);

    // sendFile сам ставить Content-Type за розширенням, наприклад image/png.
    // nosniff забороняє браузеру вгадувати інший тип.
    res.set('X-Content-Type-Options', 'nosniff');
    res.sendFile(row.photo, { root: photosDir, acceptRanges: false });
  });
  router.all('/inventory/:id/photo', methodNotAllowed('GET, HEAD'));

  return router;
}
