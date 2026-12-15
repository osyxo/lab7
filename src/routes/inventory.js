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

  /**
   * @openapi
   * /inventory/{id}:
   *   delete:
   *     tags: [Речі]
   *     summary: Видалити річ разом із фото
   *     parameters: [{ $ref: '#/components/parameters/ItemId' }]
   *     responses:
   *       204: { description: Річ видалено }
   *       400: { $ref: '#/components/responses/BadRequest' }
   *       404: { $ref: '#/components/responses/NotFound' }
   *       405: { $ref: '#/components/responses/MethodNotAllowed' }
   *       500: { $ref: '#/components/responses/ServerError' }
   */
  router.delete('/inventory/:id', async (req, res) => {
    const id = parseId(req.params.id);
    const row = await deleteItem(id);
    if (!row) throw itemNotFound(id);
    await deletePhoto(photosDir, row.photo);
    res.status(204).end();
  });
  router.all('/inventory/:id', methodNotAllowed('GET, HEAD, PATCH, DELETE'));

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

  /**
   * @openapi
   * /inventory/{id}/photo:
   *   put:
   *     tags: [Фото]
   *     summary: Додати або замінити фото
   *     parameters: [{ $ref: '#/components/parameters/ItemId' }]
   *     requestBody:
   *       required: true
   *       content:
   *         multipart/form-data:
   *           schema:
   *             type: object
   *             required: [photo]
   *             properties:
   *               photo:
   *                 type: string
   *                 format: binary
   *                 description: JPEG, PNG, GIF або WebP, до 5 МБ
   *     responses:
   *       200:
   *         description: Фото замінено
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/Item' }
   *       201:
   *         description: Фото додано вперше
   *         headers:
   *           Location:
   *             description: Адреса фото
   *             schema: { type: string, example: /inventory/1/photo }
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
  router.put('/inventory/:id/photo', requireType('multipart/form-data'), uploadPhoto, async (req, res) => {
    const id = parseId(req.params.id);
    if (!req.file) throw new HttpError(400, 'Передайте файл у полі photo');
    const photo = await savePhoto(photosDir, req.file);

    let row;
    try {
      row = await setItemPhoto(id, photo);
      if (!row) throw itemNotFound(id);
    } catch (err) {
      await deletePhoto(photosDir, photo); // новий файл не прив'язано до речі
      throw err;
    }

    const item = toItem(row);
    if (row.old_photo) {
      await deletePhoto(photosDir, row.old_photo);
    } else {
      res.status(201).location(item.photoUrl);
    }
    res.json(item);
  });
  router.all('/inventory/:id/photo', methodNotAllowed('GET, HEAD, PUT'));

  return router;
}
