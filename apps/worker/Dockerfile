FROM node:24-bookworm-slim AS build
WORKDIR /homepanel
COPY . .
RUN npm ci --workspace @homepanel/worker --include-workspace-root=false --omit=dev

FROM ghcr.io/esphome/esphome:2026.12.0
COPY --from=build /usr/local/bin/node /usr/local/bin/node
WORKDIR /homepanel
COPY --from=build /homepanel/node_modules node_modules
COPY --from=build /homepanel/packages packages
COPY --from=build /homepanel/apps/worker apps/worker
COPY --from=build /homepanel/firmware firmware
ENV WORKER_HOST=0.0.0.0
ENTRYPOINT ["node","apps/worker/src/main.ts"]
