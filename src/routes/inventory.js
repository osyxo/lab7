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

  return router;
}
