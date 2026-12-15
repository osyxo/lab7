import path from 'node:path';
import swaggerJsdoc from 'swagger-jsdoc';

const errorDescriptions = {
  BadRequest: 'Некоректні дані запиту',
  NotFound: 'Річ або фото не знайдено',
  TooLarge: 'Фото більше 5 МБ або JSON більший за 100 КБ',
  UnsupportedType: 'Неправильний Content-Type запиту',
  ServerError: 'Внутрішня помилка сервера',
};

const errorContent = {
  'application/json': { schema: { $ref: '#/components/schemas/Error' } },
};

const responses = {
  MethodNotAllowed: {
    description: 'Метод не підтримується для цього шляху',
    headers: { Allow: { description: 'Дозволені методи', schema: { type: 'string' } } },
    content: errorContent,
  },
};
for (const [name, description] of Object.entries(errorDescriptions)) {
  responses[name] = { description, content: errorContent };
}

const itemProperties = {
  id: { type: 'integer', example: 1 },
  name: { type: 'string', maxLength: 100, example: 'Ноутбук' },
  description: { type: 'string', maxLength: 1000, example: 'Аудиторія 301' },
  photoUrl: { type: 'string', nullable: true, example: '/inventory/1/photo' },
};

// Спільна частина документації. Опис кожної операції стоїть
// у коментарі @openapi безпосередньо над її маршрутом.
export const openapiSpec = swaggerJsdoc({
  failOnErrors: true,
  definition: {
    openapi: '3.0.3',
    info: { title: 'Сервіс інвентаризації', version: '1.0.0' },
    components: {
      parameters: {
        ItemId: {
          name: 'id',
          in: 'path',
          required: true,
          description: 'Ідентифікатор речі',
          schema: { type: 'integer', minimum: 1, maximum: 2147483647 },
        },
      },
      schemas: {
        Item: {
          type: 'object',
          required: ['id', 'name', 'description', 'photoUrl'],
          properties: itemProperties,
        },
        FoundItem: {
          type: 'object',
          required: ['id', 'name', 'description'],
          properties: itemProperties,
        },
        Error: {
          type: 'object',
          required: ['error'],
          properties: {
            error: {
              type: 'object',
              required: ['status', 'message'],
              properties: {
                status: { type: 'integer', example: 404 },
                message: { type: 'string', example: 'Річ з id 99 не знайдено' },
              },
            },
          },
        },
      },
      responses,
    },
  },
  apis: [path.join(import.meta.dirname, 'routes/*.js')],
});
