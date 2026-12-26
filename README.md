# TaskManager : application microservices (dépôt applicatif)

| Service | Rôle | Persistance | Routes |
|---|---|---|---|
| user-service | Inscription, login (JWT) | PostgreSQL | `/api/users/register`, `/login`, `/me` |
| task-service | CRUD des tâches (métier) | MongoDB | `/api/tasks` |
| notification-service | Réception des notifications | mémoire | `/notify`, `/api/notifications` |

Chaque service expose `/health` et `/metrics` (Prometheus).

## Lancer en local
```bash
docker compose up --build
curl -X POST localhost:3001/api/users/register -H 'Content-Type: application/json' -d '{"email":"a@b.c","password":"secret123"}'
TOKEN=$(curl -s -X POST localhost:3001/api/users/login -H 'Content-Type: application/json' -d '{"email":"a@b.c","password":"secret123"}' | jq -r .token)
curl -X POST localhost:3002/api/tasks -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"title":"Ma première tâche"}'
curl localhost:3003/api/notifications
```

## Tests
```bash
cd services/<service> && npm ci && npm test
```

## CI/CD
`.github/workflows/ci.yml` : tests → build → Trivy → push GHCR → mise à jour du dépôt `taskmanager-gitops` → ArgoCD déploie.
Secret requis : `GITOPS_TOKEN`.
