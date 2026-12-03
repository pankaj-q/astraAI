FROM node:24-bookworm-slim

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY Services/AuthService/package*.json ./Services/AuthService/

RUN npm ci --prefix Services/AuthService

COPY Services/AuthService/ ./Services/AuthService/

COPY Shared/ ./Shared/

WORKDIR /app/Services/AuthService

EXPOSE 8001

CMD ["npm", "start"]