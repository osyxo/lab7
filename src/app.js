import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { errorHandler, methodNotAllowed, notFound } from './errors.js';
import { createFormsRouter } from './routes/forms.js';
import { createInventoryRouter } from './routes/inventory.js';
import { openapiSpec } from './swagger.js';

// swagger-ui-express підключається через use, тому методи перевіряємо самі.
function onlyGet(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD') {
    next();
  } else {
    methodNotAllowed('GET, HEAD')(req, res);
  }
}

export function createApp(photosDir) {
  const app = express();

  app.use(createFormsRouter(photosDir));
  app.use(createInventoryRouter(photosDir));

  app.use('/docs', onlyGet, swaggerUi.serve, swaggerUi.setup(openapiSpec));

  // Порядок важливий: сюди запит доходить, лише якщо жоден маршрут вище не підійшов.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
