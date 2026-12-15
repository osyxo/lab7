import path from 'node:path';
import { Router } from 'express';
import { HttpError, methodNotAllowed, requireType } from '../errors.js';
import { createItem, getItem, toItem } from '../inventory.js';
import { renderItemPage } from '../pages.js';
import { deletePhoto, savePhoto, uploadPhoto } from '../photos.js';
import { parseDescription, parseId, parseName } from '../validation.js';

const formsDir = path.join(import.meta.dirname, '../../forms');

export function createFormsRouter(photosDir) {
  const router = Router();

  // Браузеру після надсилання форми показуємо сторінку, іншим клієнтам - JSON.
  router.use(['/register', '/search'], (req, res, next) => {
    res.locals.html = req.accepts(['json', 'html']) === 'html';
    next();
  });

  /**
   * @openapi
   * /RegisterForm.html:
   *   get:
   *     tags: [Форми]
   *     summary: Форма реєстрації
   *     responses:
   *       200:
   *         description: HTML-сторінка з формою
   *         content:
   *           text/html:
   *             schema: { type: string }
   *       405: { $ref: '#/components/responses/MethodNotAllowed' }
   */
  router.get('/RegisterForm.html', (req, res) => {
    res.sendFile('RegisterForm.html', { root: formsDir, acceptRanges: false });
  });
  router.all('/RegisterForm.html', methodNotAllowed('GET, HEAD'));

  /**
   * @openapi
   * /register:
   *   post:
   *     tags: [Форми]
   *     summary: Зареєструвати річ
   *     requestBody:
   *       required: true
   *       content:
   *         multipart/form-data:
   *           schema:
   *             type: object
   *             required: [inventory_name]
   *             properties:
   *               inventory_name: { type: string, maxLength: 100 }
   *               description: { type: string, maxLength: 1000 }
   *               photo:
   *                 type: string
   *                 format: binary
   *                 description: JPEG, PNG, GIF або WebP, до 5 МБ
   *     responses:
   *       201:
   *         description: Річ створено
   *         headers:
   *           Location:
   *             description: Адреса створеної речі
   *             schema: { type: string, example: /inventory/1 }
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/Item' }
   *           text/html:
   *             schema: { type: string }
   *       400: { $ref: '#/components/responses/BadRequest' }
   *       405: { $ref: '#/components/responses/MethodNotAllowed' }
   *       413: { $ref: '#/components/responses/TooLarge' }
   *       415: { $ref: '#/components/responses/UnsupportedType' }
   *       500: { $ref: '#/components/responses/ServerError' }
   */
  router.post('/register', requireType('multipart/form-data'), uploadPhoto, async (req, res) => {
    const name = parseName(req.body.inventory_name);
    const description = parseDescription(req.body.description ?? '');
    const photo = req.file ? await savePhoto(photosDir, req.file) : null;

    let row;
    try {
      row = await createItem({ name, description, photo });
    } catch (err) {
      await deletePhoto(photosDir, photo); // запис не створено, тому файл нікому не потрібен
      throw err;
    }

    const item = toItem(row);
    res.status(201).location(`/inventory/${item.id}`);
    if (res.locals.html) {
      res.send(renderItemPage('Річ зареєстровано', item));
    } else {
      res.json(item);
    }
  });
  router.all('/register', methodNotAllowed('POST'));

  return router;
}
