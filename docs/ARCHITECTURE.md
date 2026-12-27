# Architecture de TaskManager

- **user-service** : inscription et connexion (JWT), base PostgreSQL.
- **task-service** : CRUD des tâches, base MongoDB, notifie notification-service.
- **notification-service** : reçoit les événements, stockage en mémoire.

Chaque service expose `/health` et `/metrics` (Prometheus).

## Chaîne CI/CD
Push ou PR, puis GitHub Actions (tests, build, scan Trivy), publication sur GHCR,
commit du nouveau tag dans le dépôt `taskmanager-gitops`, puis déploiement par ArgoCD sur k3s.

## Supervision
Prometheus collecte `/metrics` via des ServiceMonitor ; Grafana affiche un tableau de bord
et l'alerte `ServiceDown` signale un déploiement sans pod disponible.
