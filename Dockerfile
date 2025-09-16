# Multi-stage build: build with Node, serve with Nginx

# 1) Builder stage
FROM node:20-alpine AS builder
WORKDIR /app

# Install dependencies first (better layer caching)
COPY package*.json ./
# Use npm install because package-lock.json may be out-of-date with package.json
RUN npm install --no-audit --no-fund

# Copy the rest of the source and build
COPY . .
# Build production bundle
RUN npm run build

# 2) Runtime stage (Node/Express)
FROM node:20-alpine AS runtime
WORKDIR /app

# Copy only the built assets and server
COPY --from=builder /app/dist ./dist
COPY server.js ./

# Install minimal dependency (express) without copying full dev tree
RUN npm install --no-audit --no-fund express

ENV NODE_ENV=production

# Cloud Run provides PORT; bind to 0.0.0.0
CMD ["node", "server.js"]
