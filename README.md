# Taskboard — Docker deployment lab
A Node.js HTTP server, PostgreSQL database and browser UI. No Docker files are provided: writing them is the exercise.

## Application contract
- Node.js 22, npm install, npm start
- PORT defaults to 3000; binds to 0.0.0.0
- DATABASE_URL is required: postgresql://USER:PASSWORD@HOST:5432/DBNAME (URL-encode special characters)
- PostgreSQL database must exist and be reachable at startup; the app creates its tasks table automatically.
- GET / serves the UI; GET /health checks database connectivity; GET/POST /api/tasks and PATCH/DELETE /api/tasks/:id manage tasks.

## Deployment challenge
1. Create a Dockerfile and .dockerignore. Build and tag the image.
2. Run PostgreSQL with a named volume and private Docker network. Keep port 5432 unpublished.
3. Run the app on the same network with DATABASE_URL set; test port 3000 locally.
4. Write compose.yaml for app and database, including database healthcheck, startup readiness and restart policy. Store secrets outside Git.
5. Add Nginx as reverse proxy; expose only its HTTP port. On GCP allow TCP 80 only as needed; avoid exposing the database. For public production use TLS and authentication; this demo has neither, so restrict access to your IP or use an SSH tunnel.
6. Verify /health, create a task, recreate containers without deleting volumes, verify persistence, inspect logs and document deployment.

Suggested next step: push source and your deployment files to GitHub, then add CI/CD later. Never commit .env or credentials.
