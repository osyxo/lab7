import { renderErrorPage } from './pages.js';

// Помилка, яку ми створюємо самі: має код стану і текст для клієнта.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Тексти для помилок, які створили Express або його middleware.
const DEFAULT_MESSAGES = {
  400: 'Некоректний запит: перевірте адресу і тіло запиту',
  404: 'Файл не знайдено',
  413: 'Тіло запиту завелике',
  415: 'Формат або кодування тіла запиту не підтримується',
};

// Для існуючого шляху з непідтримуваним методом.
export function methodNotAllowed(allow) {
  return (req, res) => {
    res.set('Allow', allow);
    throw new HttpError(405, `Метод ${req.method} не підтримується. Дозволені: ${allow}`);
  };
}

// Перевіряє Content-Type запиту до того, як розбирати тіло.
export function requireType(type) {
  return (req, res, next) => {
    if (!req.is(type)) {
      throw new HttpError(415, `Очікується Content-Type: ${type}`);
    }
    next();
  };
}

// Спрацьовує, якщо жоден маршрут не підійшов.
export function notFound(req) {
  throw new HttpError(404, `Шлях ${req.path} не існує`);
}

// Єдине місце, де формується відповідь із помилкою.
// Express розпізнає обробник помилок саме за чотирма параметрами.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const status = err.status ?? 500;
  let message = DEFAULT_MESSAGES[status] ?? 'Внутрішня помилка сервера';
  if (err instanceof HttpError) {
    message = err.message;
  }
  if (status >= 500) {
    console.error(err);
  }

  res.status(status);
  if (res.locals.html) {
    res.send(renderErrorPage(status, message));
  } else {
    res.json({ error: { status, message } });
  }
}
