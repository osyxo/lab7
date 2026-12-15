import express from 'express';
import { errorHandler, notFound } from './errors.js';
import { createFormsRouter } from './routes/forms.js';
import { createInventoryRouter } from './routes/inventory.js';

export function createApp(photosDir) {
  const app = express();

  app.use(createFormsRouter(photosDir));
  app.use(createInventoryRouter(photosDir));

  // Порядок важливий: сюди запит доходить, лише якщо жоден маршрут вище не підійшов.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
