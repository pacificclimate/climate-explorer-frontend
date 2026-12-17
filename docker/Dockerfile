FROM node:24-bookworm-slim

RUN apt-get update && \
    apt-get upgrade -y && \
    rm -rf /var/lib/apt/lists/*

RUN npm install --global npm@12 --ignore-scripts --min-release-age=7 && \
    test "$(node --version | cut -d. -f1 | tr -d v)" = "24" && \
    test "$(npm --version | cut -d. -f1)" = "12" && \
    npm install --global serve@14.2.8 --ignore-scripts --min-release-age=7 && \
    npm cache clean --force && \
    rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx \
    /opt/yarn-v* /usr/local/bin/yarn /usr/local/bin/yarnpkg

COPY --chown=node build /app
COPY --chown=node docker/entrypoint.sh /app/docker/entrypoint.sh
COPY --chown=node docker/configure-public-url.mjs /app/docker/configure-public-url.mjs
WORKDIR /app

USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 CMD [ "node", "-e", "fetch('http://localhost:8080/healthcheck.js', { signal: AbortSignal.timeout(5000) }).then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" ]

ENTRYPOINT ["docker/entrypoint.sh"]
