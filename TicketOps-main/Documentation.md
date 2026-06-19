# Cloud Project - Microservices Ticketing System

## 1. Project Overview
This project is a microservices-based Customer Support Ticketing System designed to be hosted on a Linux environment and orchestrated via Kubernetes. It consists of multiple independent services that communicate with each other over an internal network, containerized using Docker to ensure consistency across Development, Testing, and Production environments.

## 2. Project Structure & Components
The project is divided into several specialized microservices and configuration directories:

*   **`frontend/`**: The user interface of the application, built with HTML/JS/CSS and served by an optimized Nginx web server (`nginx:alpine`).
*   **`ticket-service/`**: A backend Python/FastAPI service responsible for managing ticket data and business logic.
*   **`support-service/`**: A backend Python/FastAPI service designed for support agent interactions.
*   **`reporting-service/`**: A backend Python/FastAPI service used to generate statistics and metrics.
*   **`notification-service/`**: A backend Python/FastAPI service that handles automated alerts and notifications.
*   **`db-init/`**: Contains SQL initialization scripts that automatically seed the PostgreSQL database upon startup.
*   **`k8s/`**: Contains the Kubernetes manifests (.yaml files) for deploying the entire stack to a production Kubernetes cluster.

## 3. Local Development Environments Setup
The project uses Docker Compose to run the entire stack locally. We have defined distinct configurations for different environments, allowing them to run simultaneously on a single machine without port conflicts.

### Prerequisites
*   Docker and Docker Compose must be installed on your machine.
*   No local Python or Node dependencies are required; Docker handles everything.

### Running the Development Environment
The Dev environment exposes the backend API ports (8001-8004) and the database (5432) to your host machine for easy debugging. The frontend runs on port 8080.
```bash
docker-compose -f docker-compose.dev.yml up --build -d
```
*   **Access the App**: `http://localhost:8080`

### Running the Testing Environment
The Test environment uses isolated volume mounts (`test_postgres_data`) and shifted ports (Frontend on 8090, DB on 5442) to prevent interference with your dev data.
```bash
docker-compose -f docker-compose.test.yml up --build -d
```
*   **Access the App**: `http://localhost:8090`

### Running the Production Environment (Locally)
The Prod environment mimics a real deployment. The database port is *not* exposed to the host for security. The frontend runs on the standard HTTP port 80.
```bash
docker-compose -f docker-compose.prod.yml up --build -d
```
*   **Access the App**: `http://localhost`

### Stopping Environments
To stop an environment and preserve data:
```bash
docker-compose -f <filename>.yml down
```

## 4. Deploying the Platform
The platform is designed to be deployed onto a Linux host utilizing Kubernetes for orchestration.

### Deploying to a Single Linux VM (via Docker Compose)
For a simple, single-node deployment (e.g., AWS EC2, DigitalOcean Droplet):
1.  Clone this repository onto the Linux machine.
2.  Navigate to the project root.
3.  Run the production compose file:
    ```bash
    sudo docker-compose -f docker-compose.prod.yml up --build -d
    ```

### Deploying with Kubernetes (k8s)
For a scalable, highly-available deployment, apply the provided Kubernetes manifests from the `k8s/` directory to your cluster (e.g., Minikube, EKS, GKE).
1.  Ensure you have a running Kubernetes cluster and `kubectl` configured.
2.  Apply the backend and database deployments:
    ```bash
    kubectl apply -f k8s/postgres-deployment.yaml
    kubectl apply -f k8s/ticket-deployment.yaml
    kubectl apply -f k8s/support-deployment.yaml
    kubectl apply -f k8s/reporting-deployment.yaml
    kubectl apply -f k8s/notification-deployment.yaml
    ```
3.  Apply the frontend deployment:
    ```bash
    kubectl apply -f k8s/frontend-deployment.yaml
    ```
4.  Apply the internal services configuration to establish networking:
    ```bash
    kubectl apply -f k8s/services.yaml
    ```
5.  Verify the pods are running:
    ```bash
    kubectl get pods
    ```
