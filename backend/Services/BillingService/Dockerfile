FROM node:24-bookworm-slim

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY Services/BillingService/package*.json ./Services/BillingService/

RUN npm ci --prefix Services/BillingService

COPY Services/BillingService/ ./Services/BillingService/


COPY Shared/ ./Shared/

WORKDIR /app/Services/BillingService

EXPOSE 8004

CMD ["npm", "start"]