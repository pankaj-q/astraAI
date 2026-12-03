FROM node:24-bookworm-slim

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY Services/AgentService/package*.json ./Services/AgentService/

RUN npm ci --prefix Services/AgentService

COPY Services/AgentService/ ./Services/AgentService/

COPY Shared/ ./Shared/

WORKDIR /app/Services/AgentService

EXPOSE 8003

CMD ["npm", "start"]