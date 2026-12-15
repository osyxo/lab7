import dotenv from 'dotenv';
import pg from 'pg';

// Читає .env, якщо він є. Змінні, які вже задав Docker Compose, не перезаписує.
dotenv.config({ quiet: true });

// Пул тримає кілька відкритих з'єднань і видає вільне кожному запиту.
export const pool = new pg.Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  connectionTimeoutMillis: 5000,
});

// Якщо база раптово зупинилась, без цього обробника впав би весь сервер.
pool.on('error', (err) => {
  console.error("Втрачено з'єднання з базою:", err.message);
});
