# Build from the repository root: docker build -f server/Dockerfile .
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci -w server --omit=dev
COPY server/src server/src
USER node
EXPOSE 4000
CMD ["sh", "-c", "node server/src/db/migrate.js && exec node server/src/index.js"]
