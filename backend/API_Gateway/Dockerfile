FROM node:24-bookworm-slim

WORKDIR /app

# Copy backend package files
COPY package*.json ./

# Install backend dependencies
RUN npm ci

# Copy API Gateway package files
COPY API_Gateway/package*.json ./API_Gateway/

# Install API Gateway dependencies
RUN npm ci --prefix API_Gateway

# Copy API Gateway source code
COPY API_Gateway/ ./API_Gateway/

# Copy Shared Redis
COPY Shared/ ./Shared/

WORKDIR /app/API_Gateway

EXPOSE 8000

CMD ["npm", "start"]