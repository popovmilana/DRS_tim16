FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
# Zamenjuje samo ENGINE_UPSTREAM, ostale $promenljive nginx-a ostaju netaknute
ENV ENGINE_UPSTREAM=engine:5000 \
    NGINX_ENVSUBST_FILTER=^ENGINE_UPSTREAM$
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80