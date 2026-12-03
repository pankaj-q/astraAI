FROM node:24-bookworm-slim

WORKDIR /app

COPY API_Gateway/package*.json ./API_Gateway/

WORKDIR /app/API_Gateway

RUN npm ci

COPY API_Gateway/ .

COPY Shared ./shared

EXPOSE 8000

CMD ["npm", "start"]