# Server target: the editor plus the render API (POST /api/render, GET /api/health).
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Both are baked into the build: the sub-path the app is served under (e.g. /cv)
# and the documents API of the host application (default: <BASE_PATH>/../api/cv/documents).
ARG BASE_PATH=""
ARG NEXT_PUBLIC_DOCUMENTS_API=""
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build:server

FROM node:24-slim
ARG BASE_PATH=""
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1 BASE_PATH=$BASE_PATH
WORKDIR /app
COPY --from=build /app/.next/standalone ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + process.env.BASE_PATH + '/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "server.js"]
