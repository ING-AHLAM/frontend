# Frontend — DevOps TP

React single-page application for the DevOps Task Board.

## Stack

| Component | Choice |
|---|---|
| UI | React 19 |
| Build tool | Vite 8 |
| Tests | Vitest + Testing Library (jsdom) |
| Production server | Nginx 1.29, unprivileged image, port `8080` |
| Runtime user | UID `101` (non-root Nginx user) |
| Container port | `8080` (mapped to host `3000` by Compose) |

Exact dependency versions are locked in `package-lock.json`.

## How the frontend talks to the backend

The browser always calls the relative path `/api/tasks`.

- **Development (`npm run dev`)**: Vite proxies `/api` to `http://localhost:8080`.
- **Production container**: Nginx proxies `/api/` to `${BACKEND_URL}`. Compose sets
  `BACKEND_URL=http://backend:8080`, so the browser only talks to the frontend
  container and there are no CORS issues.

## Local development (optional, Node.js 22+)

```bash
npm ci
npm run dev      # http://localhost:5173
npm test         # Vitest
npm run build    # production files in dist/
```

## Docker image

```bash
docker build -t pyahlam/frontend:local .
docker run --rm -p 3000:8080 \
  -e BACKEND_URL=http://host.docker.internal:8080 \
  pyahlam/frontend:local
```

`Dockerfile` is a multi-stage build:

1. `deps` — `npm ci` from `package-lock.json`.
2. `build` — `npm run build`, output in `/app/dist`.
3. `test` — `npm test`; built only when Jenkins targets it, never shipped.
4. `runtime` — static files copied into `nginxinc/nginx-unprivileged:1.29-alpine`.

The runtime image contains no Node.js, npm, source code, tests or build tools.

## Jenkins pipeline (`Jenkinsfile`)

Required Jenkins credential (Username with password):

| Credential ID | Username | Password |
|---|---|---|
| `dockerhub-creds` | `pyahlam` | Docker Hub **access token** (Read & Write) |

Stages: **Checkout → Install Dependencies → Build → Test → Docker Build →
Docker Login → Docker Push**.

Published tags:

- `pyahlam/frontend:latest`
- `pyahlam/frontend:sha-<first 12 characters of the Git commit SHA>`

The Jenkins agent only needs Docker CLI access and Git (no Node.js installed on
the agent). The `Test` stage runs `docker build --target test .`; the normal
runtime build does not execute tests.

The pipeline polls the repository every ~5 minutes (`pollSCM('H/5 * * * *')`)
and can also be started manually with **Build Now**.
