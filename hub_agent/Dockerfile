# The hub agent App image. The Supervisor no longer passes BUILD_FROM (removed in
# Supervisor 2026.04), so the base image is named here, pinned by digest (the node:24-alpine
# index on 9 Dec 2026, from Ops on #122). Multi-arch: aarch64 for the hub, amd64 for a bench
# VM. The image is built only by CI in the public App repository, from the committed
# dist/hub-agent.mjs (written by `pnpm --filter @home/hub-agent build`); hubs never build
# (decision 0013). No RUN, ADD or ARG BUILD_FROM: the release checks refuse them.
FROM node:24-alpine@sha256:c20202e30389495313c0525dea9595a486ff2b09dda6bdf40bf95706e2498a54

WORKDIR /app
COPY dist/hub-agent.mjs ./hub-agent.mjs

ENV NODE_ENV=production
# Runs as root: the Supervisor writes /data/options.json for root, and the agent opens no port.
CMD ["node", "/app/hub-agent.mjs"]
