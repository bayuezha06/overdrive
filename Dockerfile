FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
WORKDIR /app
ENV HOST=0.0.0.0 PORT=4173 DATA_DIR=/app/data NODE_ENV=production
COPY --from=build /app/dist dist
COPY --from=build /app/node_modules node_modules
COPY package.json ./
RUN mkdir -p data && chown node:node data
USER node
EXPOSE 4173
CMD ["node","dist/server.mjs"]
