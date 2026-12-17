FROM node:22-bookworm-slim AS build
WORKDIR /app/frontend

ENV HUSKY=0 CI=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# Railway passes these public client settings as build arguments.
ARG EXPO_PUBLIC_SUPABASE_URL
ARG EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
RUN test -n "$EXPO_PUBLIC_SUPABASE_URL" && \
    test -n "$EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY" && \
    npm run build:web && \
    npm run test:smoke

FROM nginx:stable-alpine AS runtime
ENV PORT=8080
# Only substitute PORT, preserving Nginx variables such as $uri.
ENV NGINX_ENVSUBST_FILTER=^PORT$
COPY deploy/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
