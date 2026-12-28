FROM node:24-trixie AS build
RUN apt-get update && apt-get install -y --no-install-recommends python3-venv libfreetype6 && rm -rf /var/lib/apt/lists/*
WORKDIR /homepanel
ENV ASTRO_TELEMETRY_DISABLED=1
COPY . .
RUN npm ci && npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /homepanel
COPY --from=build /homepanel/node_modules node_modules
COPY --from=build /homepanel/packages packages
COPY --from=build /homepanel/apps/api/dist apps/api/dist
COPY --from=build /homepanel/firmware/settings.example.yaml firmware/settings.example.yaml
COPY --from=build /homepanel/firmware/common.yaml firmware/common.yaml
ENV HOST=0.0.0.0 PORT=4173
CMD ["node","apps/api/dist/server/entry.mjs"]
