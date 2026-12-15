-- Виконується автоматично один раз: коли том бази ще порожній.
CREATE TABLE inventory (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        VARCHAR(100)  NOT NULL CHECK (btrim(name) <> ''),
    description VARCHAR(1000) NOT NULL DEFAULT '',
    photo       VARCHAR(50)   UNIQUE
);

COMMENT ON COLUMN inventory.photo IS 'Ім''я файлу в директорії фото; NULL, якщо фото немає';
