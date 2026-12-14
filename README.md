# Cats vs Dogs - DevOps End Term

A small Node.js (Express) voting app used to demonstrate Git, GitHub Actions,
Docker, Docker Compose, Kubernetes, Helm, CI/CD and Prometheus/Grafana monitoring.

| Path | Purpose |
|------|---------|
| `app/` | Node.js application, tests and Dockerfile |
| `docker-compose.yml` | App + MongoDB with network and persistent volume |
| `k8s/` | Deployment, Service, Job, CronJob, ConfigMap, Secret |
| `helm/catsvsdogs/` | Helm chart for the application |
| `.github/workflows/` | CI (build check) and CI/CD (build, test, publish, deploy) |
| `monitoring/` | Prometheus, Alertmanager, alert rules and Grafana dashboard |

Run locally: `cd app && npm install && npm start` then open http://localhost:3000
