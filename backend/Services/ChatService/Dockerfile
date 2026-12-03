FROM node:24-bookworm-slim

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY Services/ChatService/package*.json ./Services/ChatService/

RUN npm ci --prefix Services/ChatService

COPY Services/ChatService/ ./Services/ChatService/

COPY Shared/ ./Shared/

WORKDIR /app/Services/ChatService

EXPOSE 8002

CMD ["npm", "start"]