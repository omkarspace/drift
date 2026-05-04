# Production Dockerfile for Next.js frontend
FROM node:20-slim AS builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build --prefix ./

FROM node:20-slim
WORKDIR /app/frontend
RUN groupadd -r appgroup && useradd -r -g appgroup -d /home/appuser -s /bin/bash appuser
RUN mkdir -p /home/appuser && chown -R appuser:appgroup /home/appuser
COPY --from=builder /app/frontend/node_modules ./node_modules
COPY --from=builder /app/frontend/.next ./.next
COPY --from=builder /app/frontend/public ./public
COPY --from=builder /app/frontend/package.json ./package.json
RUN npm ci --omit=dev
EXPOSE 3000
USER appuser
CMD ["npm", "start"]
