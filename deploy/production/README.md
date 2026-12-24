# Frontend deployment helper

The frontend workflow publishes `ghcr.io/able034/tcmseek-frontend:<commit-sha>` and uploads `deploy-frontend.sh` to the server. The helper updates only `FRONTEND_TAG`, keeps the production environment on the server, and checks the loopback container health endpoint before completing. `rollback-frontend.sh` accepts a historical immutable SHA.

The server needs the production Compose file and read-only smoke checks from the backend repository. Install the two frontend scripts together. Deployment verifies that the public site and loopback port serve the same JavaScript entry, checks the web and research authentication responses and restores the previous manifest on failure. It leaves the host Nginx configuration unchanged.
