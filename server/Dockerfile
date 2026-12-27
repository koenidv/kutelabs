# Build from the root of the repository: docker build . -f server/Dockerfile

# The dependencies are plain JavaScript and the same for every platform.
# Installing them on the platform of the builder avoids emulation, which is slow and can get stuck.
FROM --platform=$BUILDPLATFORM oven/bun:1.4.5-alpine AS installer
WORKDIR /app

# all packages of the workspace have to be there for the lockfile to match
COPY package.json bun.lockb ./
COPY app/package.json ./app/
COPY client-runner/package.json ./client-runner/
COPY editor-mixed/package.json ./editor-mixed/
COPY server/package.json ./server/
COPY shared/package.json ./shared/
RUN bun install --frozen-lockfile --production --ignore-scripts --linker hoisted \
  --filter @kutelabs/server --filter @kutelabs/shared

COPY server ./server
COPY shared ./shared
RUN rm -rf app client-runner editor-mixed

FROM oven/bun:1.4.5-alpine AS runner
WORKDIR /app
RUN apk add --no-cache docker-cli
VOLUME [ "/data", "/var/run/docker.sock" ]

COPY --from=installer /app ./

ENV ENV=production
ENV NODE_ENV=production
ENV PORT=3000
ENV DATA_DIR=/data

EXPOSE 3000
WORKDIR /app/server
CMD ["bun", "run", "src/index.ts"]
