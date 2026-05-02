FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
# `npm ci` requires a committed package-lock.json; this repo ignores the lockfile by default.
RUN npm install --omit=dev --no-audit --no-fund

COPY . .

EXPOSE 3000

CMD ["npm", "start"]
