FROM node:22-alpine AS build

WORKDIR /app

# lockfile ごと入れて npm ci にする。npm install だと本番ビルド時に依存が
# 再解決され、手元で検証したものと同じバンドルが出る保証がない。
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src

RUN npm run build


FROM nginx:1.27-alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
