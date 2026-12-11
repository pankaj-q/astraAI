<div align="center">

<img src="frontend/public/favicon.svg" width="72" alt="AstraAI logo" />

# AstraAI

### A multi-agent AI workspace — chat, code, search, images, PDFs and presentations in one place.

[![CI/CD](https://github.com/pankaj-q/astraAI/actions/workflows/deploy.yml/badge.svg)](https://github.com/pankaj-q/astraAI/actions/workflows/deploy.yml)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Redis](https://img.shields.io/badge/Redis-ElastiCache-DC382D?logo=redis&logoColor=white)](https://redis.io)
[![AWS](https://img.shields.io/badge/AWS-ECS%20%7C%20CloudFront-FF9900?logo=amazonaws&logoColor=white)](https://aws.amazon.com)

**Live app:** [d27ju993pp03v.cloudfront.net](https://d27ju993pp03v.cloudfront.net)

<br />

<table>
  <tr>
    <td width="60%">
      <img src="docs/screenshots/home-light.jpg" width="100%" alt="AstraAI chat workspace in light theme" />
    </td>
    <td width="40%">
      <img src="docs/screenshots/sign-in.jpg" width="100%" alt="AstraAI sign-in with Google" />
    </td>
  </tr>
  <tr>
    <td align="center"><sub><b>Chat workspace</b> · light theme</sub></td>
    <td align="center"><sub><b>Secure sign-in</b> · Google + Firebase</sub></td>
  </tr>
</table>

</div>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [Services and Ports](#services-and-ports)
- [API Reference](#api-reference)
- [AI Agents](#ai-agents)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Testing](#testing)
- [Deployment](#deployment)
- [Security Notes](#security-notes)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

AstraAI is a full-stack, service-oriented AI application. A React single-page app talks to a single API gateway, which routes requests to independent Node.js services for authentication, conversations, AI agents and billing.

The AI layer is a **LangGraph-based multi-agent system**: an automatic router inspects each request and dispatches it to the most suitable agent (chat, web search, coding, PDF, PPT, image, or RAG over uploaded files).

Sessions are stored in Redis, user and conversation data live in MongoDB, generated files are stored in S3, and vector search uses Qdrant.

---

## Features

| Area | Highlights |
| --- | --- |
| **Authentication** | Firebase (Google) sign-in, server-side ID-token verification, Redis-backed HttpOnly session cookies |
| **Multi-agent AI** | Automatic intent routing plus explicit agent selection |
| **Chat** | Persistent conversations, streaming-style typing sound, Markdown + syntax highlighting |
| **Search** | Live web research via Tavily |
| **Coding** | Code generation, debugging and explanation |
| **Documents** | PDF creation and RAG over uploaded PDFs |
| **Presentations** | AI-generated PPTX decks |
| **Images** | Image generation and image-based RAG |
| **Billing** | Razorpay orders, payment verification and credit plans |
| **Credits** | Per-user credit tracking and per-agent rate limits |
| **UX** | Dark/light theme, responsive layout, artifacts panel, billing drawer |

---

## Architecture

```mermaid
flowchart LR
    U[Browser] --> CF[CloudFront]
    CF -->|static assets| S3F[(S3 · frontend)]
    CF -->|/api/*| ALB[Application Load Balancer]

    ALB --> GW[API Gateway :8000]

    GW --> AUTH[Auth Service :8001]
    GW --> CHAT[Chat Service :8002]
    GW --> AGENT[Agent Service :8003]
    GW --> BILL[Billing Service :8004]

    AUTH --> MONGO[(MongoDB Atlas)]
    CHAT --> MONGO
    AGENT --> MONGO
    BILL --> MONGO

    AUTH --> REDIS[(ElastiCache Redis)]
    AGENT --> REDIS
    GW --> REDIS

    AGENT --> LLM[LLM Providers<br/>Groq · OpenRouter · Google]
    AGENT --> TAVILY[Tavily Search]
    AGENT --> QDRANT[(Qdrant Vector DB)]
    AGENT --> S3A[(S3 · artifacts)]

    U -. Firebase Auth .-> FB[Firebase]
```

**Request flow:** the browser calls same-origin `/api/*` on CloudFront. CloudFront forwards those paths to the ALB, the gateway validates the session cookie in Redis, and proxies the request to the target service. Services never talk to the browser directly.

---

## Tech Stack

<table>
<tr>
<td valign="top" width="50%">

**Frontend**
- React 19 + Vite 8
- Redux Toolkit
- Tailwind CSS 4
- Firebase Auth
- Axios
- Framer Motion
- React Markdown + Highlight.js
- Lucide icons

</td>
<td valign="top" width="50%">

**Backend & Infrastructure**
- Node.js 24 + Express 5
- MongoDB / Mongoose
- Redis (ElastiCache)
- Firebase Admin SDK
- LangGraph / LangChain
- AWS S3, ECR, ECS Fargate, ALB, CloudFront
- GitHub Actions (OIDC)
- Docker

</td>
</tr>
</table>

---

## Repository Structure

```text
astraAI/
├── .github/
│   └── workflows/
│       └── deploy.yml              # CI/CD: build, push, deploy, invalidate
├── backend/
│   ├── API_Gateway/                # Public entry point, auth middleware, proxying
│   ├── Services/
│   │   ├── AuthService/            # Firebase login, users, sessions
│   │   ├── ChatService/            # Conversations and messages
│   │   ├── AgentService/
│   │   │   ├── agents/             # chat, search, coding, pdf, ppt, image, RAG
│   │   │   ├── graph/              # LangGraph router and state
│   │   │   ├── config/             # LLM, Mongo, Redis, S3, Qdrant, rate limits
│   │   │   ├── controllers/
│   │   │   └── routes/
│   │   └── BillingService/         # Razorpay orders, verification, credits
│   ├── Shared/
│   │   └── redis/                  # Shared Redis client
│   ├── docker-compose.yaml         # Local Redis
│   └── package.json
├── docs/
│   └── screenshots/                # Preview images used in this README
└── frontend/
    ├── public/
    ├── src/
    │   ├── components/             # Chat UI, sidebar, artifacts, billing
    │   ├── features/               # API helpers and hooks
    │   ├── pages/                  # Home + Redux store
    │   ├── utils/                  # Axios, Firebase, formatting
    │   └── test/
    ├── .env.production             # Public build-time config (committed)
    ├── index.html
    └── vite.config.js
```

---

## Services and Ports

| Service | Port | Responsibility |
| --- | ---: | --- |
| **API Gateway** | `8000` | Single public API, CORS, cookie parsing, session validation, proxying |
| **Auth Service** | `8001` | Firebase token verification, user upsert, Redis session create/delete |
| **Chat Service** | `8002` | Conversation CRUD, message persistence |
| **Agent Service** | `8003` | LangGraph agents, LLM calls, S3 artifacts, PDF/PPT generation, transcription |
| **Billing Service** | `8004` | Razorpay order creation, payment verification, plan/credit updates |

**Shared infrastructure:** MongoDB Atlas (one database per service), Redis (sessions, memory, rate limits), S3 (generated artifacts), Qdrant (vector search).

---

## API Reference

All client requests go to the gateway. Protected routes require the `session` cookie.

| Method | Path | Auth | Description |
| --- | --- | :---: | --- |
| `GET` | `/health` | — | Gateway health check |
| `GET` | `/api/me` | ✅ | Current session user |
| `POST` | `/api/auth/login` | — | Exchange Firebase ID token for a session cookie |
| `GET` | `/api/auth/logout` | — | Delete the Redis session and clear the cookie |
| `POST` | `/api/auth/update-plan` | — | Update the user's plan and credits |
| `POST` | `/api/auth/deduct-credit` | — | Deduct credits for an action |
| `GET` | `/api/chat/create-conversation` | ✅ | Create a conversation |
| `GET` | `/api/chat/get-conversations` | ✅ | List the user's conversations |
| `GET` | `/api/chat/get-messages/:conversationId` | ✅ | Fetch messages |
| `POST` | `/api/chat/save-message` | ✅ | Persist a message |
| `PUT` | `/api/chat/update-conversation` | ✅ | Rename a conversation |
| `DELETE` | `/api/chat/delete-conversation` | ✅ | Delete a conversation and its messages |
| `POST` | `/api/agent/chat` | ✅ | Run the agent graph (`prompt`, `conversationId`, `agent`, optional `file`) |
| `POST` | `/api/agent/transcribe` | ✅ | Transcribe uploaded audio |
| `POST` | `/api/billing/create` | ✅ | Create a Razorpay order |
| `POST` | `/api/billing/verify` | ✅ | Verify a payment and update credits |

> `agent` may be `auto` (default) or one of `chat`, `search`, `coding`, `pdf`, `ppt`, `image`, `pdfRag`, `imageRag`.

---

## AI Agents

The router in `backend/Services/AgentService/graph/router.js` picks exactly one agent per request:

| Agent | Use case |
| --- | --- |
| `chat` | General conversation, explanations, writing |
| `search` | Current/live information via Tavily |
| `coding` | Writing, debugging, reviewing code |
| `pdf` | Creating PDF documents |
| `ppt` | Creating PowerPoint decks |
| `image` | Image generation and editing |
| `pdfRag` | Q&A over uploaded PDFs |
| `imageRag` | Q&A over uploaded images |

Uploaded PDFs and images are routed automatically by MIME type. Each agent is rate-limited per user through Redis.

---

## Getting Started

### Prerequisites

| Requirement | Version / Notes |
| --- | --- |
| Node.js | **22+** (containers run Node 24) |
| npm | 10+ |
| Docker | For local Redis (optional if you already have one) |
| MongoDB | Atlas cluster or local MongoDB |
| Firebase | Web app config + Admin service account |
| API keys | Groq, OpenRouter, Google AI, Tavily, Qdrant (for the agent service) |
| Razorpay | Test keys (billing only) |

### 1. Clone

```bash
git clone https://github.com/pankaj-q/astraAI.git
cd astraAI
```

### 2. Start Redis

```bash
cd backend
docker compose up -d
```

This starts the Redis container from `backend/docker-compose.yaml`.

### 3. Install dependencies

```bash
# Backend root (shared packages)
cd backend
npm install

# Every service has its own dependencies
for service in API_Gateway Services/AuthService Services/ChatService Services/AgentService Services/BillingService; do
  (cd "$service" && npm install)
done

# Frontend
cd ../frontend
npm install
```

### 4. Configure environment variables

Create a `.env` file inside each service directory (see [Environment Variables](#environment-variables)). At minimum:

- `MONGO_URI` + `REDIS_URL` for Auth and Agent
- `MONGO_URI` for Chat and Billing
- Provider API keys for Agent
- `VITE_*` values for the frontend

For local Firebase Admin, place the service-account JSON at:

```text
backend/Services/AuthService/serviceAccountKey.json
```

This file is **gitignored** — never commit it. In production the same JSON is injected through the `FIREBASE_SERVICE_ACCOUNT` environment variable.

### 5. Run the services

Open one terminal per service:

```bash
# Terminal 1 — API Gateway
cd backend/API_Gateway && npm run dev

# Terminal 2 — Auth
cd backend/Services/AuthService && npm run dev

# Terminal 3 — Chat
cd backend/Services/ChatService && npm run dev

# Terminal 4 — Agent
cd backend/Services/AgentService && npm run dev

# Terminal 5 — Billing
cd backend/Services/BillingService && npm run dev
```

### 6. Run the frontend

```bash
cd frontend
npm run dev
```

| App | Local URL |
| --- | --- |
| Frontend | `http://localhost:5173` |
| API Gateway | `http://localhost:8000` |
| Auth Service | `http://localhost:8001` |
| Chat Service | `http://localhost:8002` |
| Agent Service | `http://localhost:8003` |
| Billing Service | `http://localhost:8004` |

> For local development, point `VITE_SERVER_URL` in `frontend/.env` at the gateway (`http://localhost:8000`). In production it uses the same-origin CloudFront URL.

---

## Environment Variables

> Values below are **names only**. Never commit real secrets.

### API Gateway — `backend/API_Gateway/.env`

| Variable | Description |
| --- | --- |
| `PORT` | Gateway port (`8000`) |
| `AUTH_SERVICE` / `CHAT_SERVICE` / `AGENT_SERVICE` / `BILLING_SERVICE` | Internal service URLs |
| `FRONTEND_URL` | Allowed CORS origin |
| `REDIS_URL` | Redis connection string for session lookup |

### Auth Service — `backend/Services/AuthService/.env`

| Variable | Description |
| --- | --- |
| `PORT` | `8001` |
| `MONGO_URI` | MongoDB connection string |
| `REDIS_URL` | Redis connection string |
| `FIREBASE_SERVICE_ACCOUNT` | *(production only)* service-account JSON as a string |

### Chat Service — `backend/Services/ChatService/.env`

| Variable | Description |
| --- | --- |
| `PORT` | `8002` |
| `MONGO_URI` | MongoDB connection string |

### Agent Service — `backend/Services/AgentService/.env`

| Variable | Description |
| --- | --- |
| `PORT` | `8003` |
| `MONGO_URI` | MongoDB connection string |
| `CHAT_SERVICE` / `AUTH_SERVICE` | Internal service URLs |
| `REDIS_URL` | Redis connection string |
| `GROQ_API_KEY` | Groq API key |
| `OPENROUTER_API_KEY` | OpenRouter API key |
| `GOOGLE_API_KEY` | Google AI API key |
| `TAVILY_API_KEY` | Tavily search key |
| `QUDRANT_API_KEY` / `QUADRANT_URL` | Qdrant key and endpoint |
| `AWS_REGION` / `AWS_BUCKET_NAME` | S3 artifact storage |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_KEY` | *(local only)* — production uses the ECS task role |

### Billing Service — `backend/Services/BillingService/.env`

| Variable | Description |
| --- | --- |
| `PORT` | `8004` |
| `MONGO_URI` | MongoDB connection string |
| `AUTH_SERVICE` | Internal auth service URL |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Razorpay credentials |

### Frontend — `frontend/.env`

| Variable | Description |
| --- | --- |
| `VITE_SERVER_URL` | Gateway / same-origin API base URL |
| `VITE_FIREBASE_API` | Firebase web API key (public) |
| `VITE_MESSAGING_SENDER_ID` | Firebase sender ID |
| `VITE_APP_ID` | Firebase web app ID |
| `VITE_MEASURMENT_ID` | Firebase Analytics measurement ID |
| `VITE_RAZORPAY_KEY_ID` | Razorpay publishable key (public) |

`frontend/.env.production` is committed on purpose: all of these values are **public** and are inlined into the client bundle by Vite. Server secrets never belong here.

---

## Testing

```bash
# Frontend (Vitest + Testing Library)
cd frontend
npm test

# Agent service (Vitest)
cd backend/Services/AgentService
npm run test:run
```

CI currently builds and deploys on every push to `main`. Running the test suites inside CI is on the roadmap.

---

## Deployment

Production runs on AWS and is deployed automatically by [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) on every push to `main`.

```mermaid
flowchart LR
    P[Push to main] --> A[GitHub Actions]
    A -->|OIDC, no static keys| IAM[IAM Role]
    A --> B[Build Docker images]
    B --> ECR[(Amazon ECR)]
    A --> R[Register task definitions<br/>pinned to commit SHA]
    R --> ECS[ECS Fargate rolling deploy]
    ECS --> W[Wait until stable]
    A --> F[Build frontend]
    F --> S3[(S3)]
    S3 --> INV[CloudFront invalidation]
```

**Infrastructure**

| Layer | AWS / Service |
| --- | --- |
| Frontend hosting | S3 + CloudFront (OAC), `/api/*` behavior forwards to ALB |
| API | Application Load Balancer → ECS Fargate |
| Container registry | Amazon ECR (images tagged with the commit SHA) |
| Backend runtime | ECS Fargate — gateway, auth, chat, agent, billing |
| Sessions / cache | Amazon ElastiCache for Redis |
| Database | MongoDB Atlas |
| Artifacts | S3 |
| Secrets | AWS Secrets Manager (injected as ECS secrets) |
| Deploy credentials | GitHub OIDC → IAM role (no long-lived AWS keys) |

**Deployment guarantees**

- Images are immutable and pinned to the commit SHA.
- Task definitions preserve task roles and secret references.
- ECS deployment circuit breaker rolls back failed releases.
- The workflow waits for `services-stable` before deploying the frontend.
- CloudFront is invalidated after each frontend upload.

---

## Security Notes

- Sessions use `HttpOnly; Secure; SameSite=None` cookies with server-side state in Redis.
- The gateway validates sessions before proxying to protected services.
- Production credentials live in **AWS Secrets Manager**, not task definitions.
- ECS tasks use IAM roles (no static AWS keys in the agent).
- GitHub Actions authenticates with **OIDC**; no AWS keys are stored in the repository.
- Firebase web keys and the Razorpay publishable key are public by design; server keys are never shipped to the browser.
- Rotate third-party keys periodically and keep `serviceAccountKey.json` out of version control.

---

## Roadmap

- [ ] Token-by-token streaming (SSE) for agent responses
- [ ] Staging environment with PR previews
- [ ] Sentry error tracking and uptime monitoring
- [ ] Custom domain with Route 53 + ACM
- [ ] Razorpay live mode and webhook signature verification
- [ ] Mongo Atlas backups and multi-AZ Redis
- [ ] Test suites running in CI

---

## Contributing

1. Create a feature branch: `git checkout -b feat/my-feature`
2. Keep the existing service boundaries and naming conventions.
3. Add or update environment variables in the relevant service and document them here.
4. Run the frontend and agent test suites before opening a PR.
5. Open a pull request describing the change and its impact.

Please never commit `.env` files, service-account JSON, or real credentials.

---

## License

No license is currently declared at the repository root. If this project will be used publicly or commercially, add a license to clarify usage rights.

---

<div align="center">

**Built with React, Node.js and LangGraph · Deployed on AWS**

</div>
