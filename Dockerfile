FROM node:24-alpine

WORKDIR /app

# Спочатку лише списки залежностей: поки вони не змінилися,
# Docker бере шар із npm ci з кешу і не встановлює все заново.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 3000 9229

# Аргументи (--host, --port, --photos-dir) додає compose.yaml.
CMD ["npm", "start"]
