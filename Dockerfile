FROM node:20-alpine AS frontend-build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS backend-build
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci
COPY server/ ./
# The API compiles against the generated database client, so generate it first.
RUN npx prisma generate
RUN npm run build

FROM nginx:stable
ARG CACHEBUST=3
RUN apt-get update && apt-get install -y curl ca-certificates && \
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && \
    apt-get install -y nodejs && \
    rm -rf /var/lib/apt/lists/*
RUN rm -f /etc/nginx/conf.d/default.conf
RUN rm -f /etc/nginx/sites-enabled/default

COPY --from=frontend-build /app/dist /usr/share/nginx/html

WORKDIR /app/server
COPY --from=backend-build /app/server/dist ./dist
COPY --from=backend-build /app/server/node_modules ./node_modules
COPY --from=backend-build /app/server/prisma ./prisma
COPY --from=backend-build /app/server/package.json ./package.json

RUN npx prisma generate

COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY nginx-security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY start.sh /start.sh
RUN chmod +x /start.sh

CMD ["/start.sh"]
