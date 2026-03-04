# Build Stage: Use lightweight Node.js Alpine image
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm install --legacy-peer-deps
COPY . .
ARG VITE_APP_API_URL
ARG VITE_APP_WS_URL
ARG VITE_APP_MEDIA_URL
ARG VITE_WEBSITE_REPORTS_API_URL
ARG VITE_WEBSITE_REPORTS_API_KEY
ENV VITE_APP_API_URL=$VITE_APP_API_URL
ENV VITE_APP_WS_URL=$VITE_APP_WS_URL
ENV VITE_APP_MEDIA_URL=$VITE_APP_MEDIA_URL
ENV VITE_WEBSITE_REPORTS_API_URL=$VITE_WEBSITE_REPORTS_API_URL
ENV VITE_WEBSITE_REPORTS_API_KEY=$VITE_WEBSITE_REPORTS_API_KEY
ENV NODE_ENV=production
RUN npm run build

# Runtime Stage: Use lightweight Nginx Alpine image
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY ssl/ /etc/nginx/ssl/
EXPOSE 80 443
CMD ["nginx", "-g", "daemon off;"] 