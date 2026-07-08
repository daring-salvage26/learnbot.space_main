# Learnbot app image. Debian slim so Prisma's default engine works without
# custom binary targets. Migrations run at container start via the entrypoint.
FROM node:20-slim AS base
WORKDIR /app
ENV NODE_ENV=production
# openssl is required by the Prisma query engine.
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

# Install dependencies (incl. dev deps needed to build).
COPY package*.json ./
RUN npm ci

# Build the app.
COPY . .
RUN npx prisma generate && npm run build

EXPOSE 3000

COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["npm", "run", "start"]
