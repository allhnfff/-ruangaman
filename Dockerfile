FROM node:24-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

COPY package.json ./
COPY server.mjs store.mjs care.mjs games.mjs moderation.mjs ./
COPY public ./public
COPY docs ./docs

RUN mkdir -p /app/data && chown -R node:node /app/data
USER node

ENV PORT=4318 DATA_DIR=/app/data
EXPOSE 4318

CMD ["node", "server.mjs"]
