# CloudDeploy

A lightweight, self-hosted alternative to Vercel for deploying React applications straight from a GitHub repository. CloudDeploy takes a repo URL, builds the project, and serves the static output on a live URL — all through a small set of decoupled microservices.


---

## Overview

CloudDeploy is built around three core services that mirror the deploy pipeline of platforms like Vercel and Netlify:

1. **Upload Service** — Accepts a GitHub repository URL, clones it, and uploads the raw source to storage.
2. **Build Service** — Picks up the cloned source, installs dependencies, and builds the React app into static HTML/CSS/JS.
3. **Distribution Service** — Publishes the built output to object storage and serves it live to end users via a public URL.

The services communicate asynchronously through a message queue, so each stage can scale (or fail and retry) independently of the others.

---

## Architecture

```
                 ┌──────────────────┐
   GitHub URL ──▶│  Upload Service   │  (EC2)
                 │  - clone repo     │
                 │  - push to S3/R2  │
                 └────────┬──────────┘
                          │  enqueue build job
                          ▼
                 ┌──────────────────┐
                 │   Queue (SQS /   │
                 │  custom Redis)   │
                 └────────┬──────────┘
                          │
                          ▼
                 ┌──────────────────┐
                 │  Build Service    │  (AWS Lambda)
                 │  - npm install    │
                 │  - npm run build  │
                 │  - push output    │
                 └────────┬──────────┘
                          │  enqueue deploy job
                          ▼
                 ┌──────────────────┐
                 │   Queue (SQS /   │
                 │  custom Redis)   │
                 └────────┬──────────┘
                          │
                          ▼
                 ┌──────────────────┐
                 │ Distribution      │  (EC2)
                 │ Service           │
                 │ - serve from      │
                 │   S3/R2 bucket    │
                 │ - make site live  │
                 └──────────────────┘
```

### Services

| Service | Responsibility | Runtime | Storage / Queue |
|---|---|---|---|
| **Upload Service** | Clones the given GitHub repo and uploads raw source files to the bucket | AWS EC2 | S3 / Cloudflare R2 |
| **Build Service** | Installs dependencies and builds the React app into static assets | AWS Lambda (auto-scales with build load) | Reads/writes S3 / R2 |
| **Distribution Service** | Serves the built static site and routes incoming traffic to the correct deployment | AWS EC2 | S3 / R2, fronts each live site |

The **Build Service** runs on Lambda specifically because build load is spiky and unpredictable — Lambda lets it scale out per-request without keeping idle compute running. The Upload and Distribution services run on long-lived EC2 instances since they handle sustained traffic (cloning and serving) rather than short bursts of compute.

---

## Tech Stack

- **Compute:** AWS EC2 (upload & distribution services), AWS Lambda (build service)
- **Storage:** AWS S3 or Cloudflare R2 (source files + built static output)
- **Messaging:** AWS SQS, or a custom Redis-backed queue (interchangeable)
- **Build target:** React applications, compiled to static HTML/CSS/JS
- **Source control integration:** GitHub (repo cloning via Git)

---

## How It Works

1. A user submits a GitHub repository URL.
2. The **Upload Service** clones the repository and uploads the raw source code to the S3/R2 bucket under a unique project/deployment ID.
3. A build job is pushed onto the queue (SQS or Redis).
4. The **Build Service** (Lambda) picks up the job, downloads the source, runs `npm install` and `npm run build`, and uploads the resulting static build artifacts back to the bucket.
5. A deploy/publish job is pushed onto the queue.
6. The **Distribution Service** picks up the artifacts and serves them publicly — this is the piece that actually makes the site "go live," mapping the deployment to a public URL and routing incoming requests to the correct static assets in the bucket.

---

## Project Structure

```
.
├── upload-service/         # Clones GitHub repos, uploads source to S3/R2
├── build-service/          # Lambda function: installs deps, builds React app
├── distribution-service/   # Serves built static sites, handles routing
├── queue/                  # SQS client OR custom Redis queue implementation
├── shared/                 # Shared types, S3/R2 client, utils
└── README.md
```

---





## Deployment

- **Upload Service** and **Distribution Service**: deploy as long-running processes on EC2 instances (behind a load balancer/reverse proxy if scaling horizontally).
- **Build Service**: package and deploy as an AWS Lambda function, triggered by messages from the queue.
- **Queue**: provision an SQS queue in AWS, or stand up a Redis instance and point all services at the same connection URL.
- **Storage**: create an S3 bucket or Cloudflare R2 bucket with public read access configured for the distribution paths.

---
