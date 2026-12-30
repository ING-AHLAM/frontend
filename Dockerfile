# syntax=docker/dockerfile:1.7

# ---- Dependencies: install exactly from package-lock.json ----
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

# ---- Build: compile the React application with Vite ----
FROM deps AS build
COPY index.html vite.config.js ./
COPY src ./src
RUN npm run build

# ---- Test: executed explicitly by the Jenkins "Test" stage ----
FROM build AS test
RUN npm test

# ---- Runtime: static files served by unprivileged Nginx on port 8080 ----
FROM nginxinc/nginx-unprivileged:1.29-alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html
COPY --chown=101:101 nginx/default.conf.template /etc/nginx/templates/default.conf.template
ENV BACKEND_URL=http://backend:8080
EXPOSE 8080
