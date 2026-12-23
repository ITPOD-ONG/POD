# The API as one image (D-053): the same image runs the server and, with another command, the migrations.
#
#   docker build -t pod-api Backend
#   docker run --rm -e DATABASE_URL=… -e CORS_ORIGINS=… pod-api node scripts/migrate.ts   # migrations
#   docker run -p 8080:8080 -e DATABASE_URL=… -e CORS_ORIGINS=… pod-api                   # the server
#
# Configuration comes only from the environment (src/config.ts); the image holds no secret and no .env file.
# The Node.js version is the repository's (.node-version).
ARG NODE_VERSION=26.14.0

# ---- build: compile src/ to dist/ with the development dependencies
FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

# ---- dependencies: what the server needs at run time, nothing else
FROM node:${NODE_VERSION}-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

# ---- the image that runs
FROM node:${NODE_VERSION}-alpine
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
# The migrations and their runner. Node runs the TypeScript sources directly, as in development; the runner
# imports the configuration, the pool and the logger from src/.
COPY sql ./sql
COPY scripts/migrate.ts ./scripts/migrate.ts
COPY src ./src
# Never root: the image's own unprivileged user.
USER node
EXPOSE 8080
# For hosts that read it (Docker, Compose). Cloud Run uses its own probe on the same address.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/api/v1/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "dist/src/server.js"]
