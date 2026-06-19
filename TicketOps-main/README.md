# Customer Support Ticketing System

A microservices-based Customer Support Ticketing System built with Python (FastAPI), PostgreSQL, Docker, and Kubernetes.

## Architecture Overview

The system consists of 5 loosely coupled services communicating via REST APIs:

1. **Frontend UI:** A premium, responsive web application serving as the interface for customers and agents. Served by Nginx, which also acts as an API gateway.
2. **Ticket Service:** Handles ticket lifecycle (creation, status updates, retrieval).
3. **Support Service:** Manages agent assignments and ticket resolution.
4. **Reporting Service:** Generates metrics by communicating with the Ticket Service API.
5. **Notification Service:** Logs notifications about ticket updates.

### Technology Stack
- **Language:** Python 3.11 (FastAPI)
- **Database:** PostgreSQL (with SQLAlchemy ORM)
- **Containerization:** Docker & Docker Compose
- **Orchestration:** Kubernetes
- **Docker Base Images:**
  - `nginx:alpine` (Frontend UI & API Gateway)
  - `python:3.11-slim` (Ticket & Notification Services)
  - `python:3.11-alpine` (Support Service)
  - `ubuntu:22.04` (Reporting Service - demonstrating complex dependency capabilities)

## Directory Structure

```text
.
├── docker-compose.yml
├── db-init/
│   └── init.sql                 # PostgreSQL DB initialization
├── ticket-service/
│   ├── src/                     # FastAPI application source
│   ├── Dockerfile
│   └── requirements.txt
├── support-service/
│   ├── src/
│   ├── Dockerfile
│   └── requirements.txt
├── reporting-service/
│   ├── src/
│   ├── Dockerfile
│   └── requirements.txt
├── notification-service/
│   ├── src/
│   ├── Dockerfile
│   └── requirements.txt
└── k8s/
    ├── postgres-deployment.yaml
    ├── ticket-deployment.yaml
    ├── support-deployment.yaml
    ├── reporting-deployment.yaml
    ├── notification-deployment.yaml
    └── services.yaml
```

## Running Multiple Environments Locally

To meet the requirements, the system supports running Development, Testing, and Production environments simultaneously on the same machine. This is achieved by utilizing Docker Compose project names (`-p`) and distinct port mappings.

### 1. Development Environment
- **Ports:** 8001-8004 (DB: 5432, Frontend UI: 8080)
- **Start:**
  ```bash
  docker-compose -p dev-env -f docker-compose.dev.yml up --build -d
  ```
- **Access the Web App:** [http://localhost:8080](http://localhost:8080)
- **Access API Docs (Ticket Service):** [http://localhost:8001/docs](http://localhost:8001/docs)

### 2. Testing Environment
- **Ports:** 8011-8014 (DB: 5442)
- **Start:**
  ```bash
  docker-compose -p test-env -f docker-compose.test.yml up --build -d
  ```
- **Access Ticket Service:** [http://localhost:8011/docs](http://localhost:8011/docs)

### 3. Production Environment
- **Ports:** 8021-8024 (DB: Internal Only)
- **Start:**
  ```bash
  docker-compose -p prod-env -f docker-compose.prod.yml up --build -d
  ```
- **Access Ticket Service:** [http://localhost:8021/docs](http://localhost:8021/docs)

### Stopping Environments
To stop a specific environment, use the corresponding project name:
```bash
docker-compose -p dev-env down
docker-compose -p test-env down
docker-compose -p prod-env down
```

## Migrating to a Linux Machine

**Important:** A strict requirement of this project is that it must be hosted on a Linux machine (not Windows or macOS).

If you are developing on a Windows or macOS machine, you must migrate this codebase to a Linux environment before final deployment or grading.

### Recommended Options:
1. **Virtual Machine:** Use VirtualBox or VMware to create a local Ubuntu 22.04 or 24.04 VM.
2. **Cloud Server:** Provision an AWS EC2 instance, DigitalOcean Droplet, or Azure VM running Linux.
3. **WSL2 (Windows Subsystem for Linux):** (Check with your instructor if this satisfies the requirement).

### Migration Steps:
1. Compress your project folder: `tar -czvf ticketing-system.tar.gz "Cloud Project"`
2. Transfer the file to your Linux host (e.g., using `scp` if using a cloud server):
   ```bash
   scp ticketing-system.tar.gz user@your-linux-ip:~
   ```
3. SSH into your Linux machine and extract the project:
   ```bash
   tar -xzvf ticketing-system.tar.gz
   cd "Cloud Project"
   ```
4. Ensure Docker and Docker Compose are installed on the Linux host, then run the environments or Kubernetes manifests as documented above.

## Deploying to Kubernetes

To deploy the entire stack to a local Kubernetes cluster (like Minikube or kind):

1. **Build Docker images locally (if using Minikube):**
   ```bash
   eval $(minikube docker-env)
   docker build -t frontend:latest ./frontend
   docker build -t ticket-service:latest ./ticket-service
   docker build -t support-service:latest ./support-service
   docker build -t reporting-service:latest ./reporting-service
   docker build -t notification-service:latest ./notification-service
   ```

2. **Apply the manifests:**
   ```bash
   kubectl apply -f k8s/postgres-deployment.yaml
   kubectl apply -f k8s/services.yaml
   kubectl apply -f k8s/frontend-deployment.yaml
   kubectl apply -f k8s/ticket-deployment.yaml
   kubectl apply -f k8s/support-deployment.yaml
   kubectl apply -f k8s/reporting-deployment.yaml
   kubectl apply -f k8s/notification-deployment.yaml
   ```

3. **Verify Deployment:**
   ```bash
   kubectl get pods
   kubectl get svc
   ```

4. **Access the services (Minikube):**
   - The services are exposed via NodePort.
   - You can get the Minikube IP by running `minikube ip` and access the services using the specified NodePorts (e.g., 30001, 30002).

## API Usage Flow Example

1. **Create a Ticket (Ticket Service)**
   ```bash
   curl -X POST "http://localhost:8001/tickets" -H "Content-Type: application/json" -d '{"title": "Cannot login", "description": "Getting 500 error on login page"}'
   ```

2. **Assign the Ticket (Support Service)**
   ```bash
   # Use the ticket ID returned from the previous step
   curl -X POST "http://localhost:8002/assign" -H "Content-Type: application/json" -d '{"ticket_id": 1, "agent_id": "agent_007"}'
   ```

3. **Resolve the Ticket (Support Service)**
   ```bash
   curl -X POST "http://localhost:8002/resolve/1"
   ```

4. **Get Metrics (Reporting Service)**
   ```bash
   curl -X GET "http://localhost:8003/metrics"
   ```

## Design Decisions

- **Loose Coupling:** The Reporting Service relies solely on the Ticket Service's REST API, adhering strictly to microservices boundaries, instead of reading directly from the Ticket database.
- **Asynchronous Communication (Simulated):** The Notification Service is invoked via HTTP, but in a real-world scenario, this would likely be a Message Queue (like RabbitMQ or Kafka).
- **Container Diversity:** We employed three distinct base images (`python:3.11-slim`, `python:3.11-alpine`, `ubuntu:22.04`) to demonstrate environment versatility across services.
