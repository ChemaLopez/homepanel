FROM node:24-bookworm-slim AS build
WORKDIR /studio
COPY . .
RUN npm ci --workspace @homepanel/worker --include-workspace-root=false --omit=dev

FROM ghcr.io/esphome/esphome:2026.12.0
COPY --from=build /usr/local/bin/node /usr/local/bin/node
WORKDIR /studio
COPY --from=build /studio/node_modules node_modules
COPY --from=build /studio/apps/domain apps/domain
COPY --from=build /studio/apps/worker apps/worker
COPY --from=build /studio/firmware firmware
ENV WORKER_HOST=0.0.0.0
ENTRYPOINT ["node","apps/worker/src/main.ts"]
