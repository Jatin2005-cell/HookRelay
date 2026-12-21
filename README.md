# HookRelay

**A Backend Webhook Management and Event Delivery Platform**

HookRelay is a backend-focused webhook management platform built with Node.js and Express. It allows clients to register webhook endpoints, publish events, and track delivery status through a REST API.

The project focuses on backend engineering concepts such as API security, asynchronous job processing, database management, rate limiting, observability, and containerized deployment.

## Features

- **Webhook Endpoint Management:** Create, retrieve, update, and delete webhook endpoints.
- **Event Management:** Publish events to registered webhook endpoints.
- **Asynchronous Processing:** BullMQ-based queue and worker implementation for webhook delivery.
- **API Key Authentication:** Protect API routes using `X-API-Key`.
- **Input Validation:** Request validation using Zod.
- **Rate Limiting:** Redis-backed API rate limiting.
- **Cursor Pagination:** Efficient pagination for endpoint and delivery records.
- **Structured Logging:** Pino logging with request IDs.
- **Health Monitoring:** Liveness and readiness endpoints.
- **Security:** Helmet, CORS configuration, API key comparison protection, and SSRF protections for endpoint URLs.
- **API Documentation:** Interactive Swagger UI.
- **Containerization:** Docker and Docker Compose support.
- **CI/CD:** GitHub Actions workflow for validation and Docker image publishing.

## Tech Stack

| Category | Technologies |
|---|---|
| Runtime | Node.js |
| Backend | Express.js |
| Database | MongoDB, Mongoose |
| Queue | BullMQ |
| Cache / Rate Limiting | Redis |
| Validation | Zod |
| Logging | Pino |
| API Documentation | Swagger / OpenAPI |
| Containerization | Docker, Docker Compose |
| CI/CD | GitHub Actions |
| Deployment | Render, MongoDB Atlas, Upstash Redis |

## Architecture

```mermaid
flowchart TD
    A[Client Application] --> B[Express REST API]

    B --> C[Security and Middleware]
    C --> D[API Routes]

    D --> E[Endpoint Service]
    D --> F[Event Service]
    D --> G[Delivery Service]

    E --> H[(MongoDB)]
    F --> H
    G --> H

    F --> I[BullMQ Queue]
    I --> J[(Redis)]
    J --> K[Delivery Worker]
    K --> L[Destination Webhook]

    C --> M[Redis Rate Limiter]
    B --> N[Pino Logger]
    B --> O[Swagger API Docs]
```

**Note:** The BullMQ worker is implemented as a separate process. The currently deployed Render Web Service runs the API; a separate production worker service has not been deployed.

## API Documentation

Live Swagger documentation:

- [Swagger UI](https://hookrelay-api-manx.onrender.com/api-docs/)
- [OpenAPI JSON](https://hookrelay-api-manx.onrender.com/api-docs.json)

### Base URL

```text
https://hookrelay-api-manx.onrender.com
```

### Authentication

Protected API routes require an API key:

```http
X-API-Key: YOUR_API_KEY
```

### API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/health` | Basic health status |
| GET | `/api/v1/health/live` | Liveness check |
| GET | `/api/v1/health/ready` | Readiness check |
| GET | `/api/v1/endpoints` | List webhook endpoints |
| POST | `/api/v1/endpoints` | Register an endpoint |
| GET | `/api/v1/endpoints/:id` | Get endpoint details |
| PATCH | `/api/v1/endpoints/:id` | Update an endpoint |
| DELETE | `/api/v1/endpoints/:id` | Delete an endpoint |
| POST | `/api/v1/events` | Publish an event |
| GET | `/api/v1/deliveries` | Retrieve delivery history |

### Example: Register a Webhook Endpoint

```http
POST /api/v1/endpoints
Content-Type: application/json
X-API-Key: YOUR_API_KEY
```

```json
{
  "name": "My Webhook",
  "url": "https://example.com/webhook"
}
```

### Example: Publish an Event

```http
POST /api/v1/events
Content-Type: application/json
X-API-Key: YOUR_API_KEY
```

```json
{
  "endpointId": "YOUR_ENDPOINT_ID",
  "eventType": "order.created",
  "payload": {
    "orderId": "ORD-101",
    "amount": 1500
  }
}
```

## Local Setup

### Prerequisites

- Node.js 22+
- npm
- MongoDB
- Redis
- Docker (optional)

### Installation

Clone the repository:

```bash
git clone https://github.com/Jatin2005-cell/HookRelay.git
cd HookRelay
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the project root:

```env
NODE_ENV=development
PORT=5000

MONGODB_URI=mongodb://127.0.0.1:27017/hookrelay_dev

REDIS_HOST=127.0.0.1
REDIS_PORT=6379

HOOKRELAY_API_KEY=replace_with_a_secure_api_key
CLIENT_URL=http://localhost:3000
```

Start the API:

```bash
npm run dev
```

The API will run at:

```text
http://localhost:5000
```

### Run the Delivery Worker Separately

After configuring MongoDB and Redis, start the worker in a separate terminal:

```bash
node src/workers/delivery.worker.js
```

The API and worker are separate processes and both need access to the same MongoDB and Redis instances.

## Docker

Build the Docker image:

```bash
docker build -t hookrelay .
```

Run the container:

```bash
docker run -p 5000:5000 --env-file .env hookrelay
```

Docker Compose configuration is also included for local API, MongoDB, and Redis services.

## Project Structure

```text
HookRelay/
├── .github/
│   └── workflows/
│       └── ci.yml
├── src/
│   ├── config/
│   ├── controllers/
│   ├── docs/
│   ├── middleware/
│   ├── models/
│   ├── queues/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── workers/
│   ├── app.js
│   └── server.js
├── .dockerignore
├── .gitignore
├── Dockerfile
├── docker-compose.yml
└── package.json
```

## Deployment and CI/CD

The API is deployed on Render using a Docker image published to Docker Hub.

The GitHub Actions workflow automates:

1. Repository checkout.
2. Node.js environment setup.
3. Dependency installation.
4. Syntax validation.
5. Docker image build.
6. Docker Hub image publishing.

The deployed API uses MongoDB Atlas and Upstash Redis.

## Engineering Highlights

- Designed a modular backend architecture with separate routes, controllers, services, and models.
- Implemented API key-based authentication and request validation.
- Added Redis-backed rate limiting and cursor-based pagination.
- Implemented a BullMQ queue and separate worker for asynchronous webhook processing.
- Added structured logging, health monitoring, and graceful shutdown handling.
- Containerized the application and configured an automated Docker publishing workflow.

## Author

**Jatin Sharma**

B.Tech Computer Science and Engineering | IIIT Bhopal

[GitHub](https://github.com/Jatin2005-cell)

---

*Built to explore production-oriented backend engineering and reliable webhook infrastructure.*
