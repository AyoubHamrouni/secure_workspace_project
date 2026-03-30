# --- Stage 1: Build the React application ---
FROM node:18-slim as builder

WORKDIR /app

# Copy package files and install dependencies
COPY src/clients/tactical-hud/package*.json ./
RUN npm install

# Copy source code and build
COPY src/clients/tactical-hud/ .
RUN npm run build

# --- Stage 2: Final image (Nginx) ---
FROM nginx:alpine

# Copy built assets to Nginx html directory
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom Nginx configuration from deployment
COPY deployment/docker/nginx.conf /etc/nginx/conf.d/default.conf

# Exposed port
EXPOSE 80

# Start command
CMD ["nginx", "-g", "daemon off;"]
