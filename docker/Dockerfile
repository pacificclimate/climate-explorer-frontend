FROM nginx/nginx-unprivileged:1.30.8-alpine-slim

USER root
RUN apk upgrade --no-cache zlib busybox busybox-binsh ssl_client

COPY --chown=10001:10001 build /app
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/entrypoint.sh docker/configure-public-url.sh /usr/local/bin/

WORKDIR /app
USER 10001:10001
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 CMD ["wget", "-q", "-T", "5", "-O", "/dev/null", "http://127.0.0.1:8080/healthcheck.js"]

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
