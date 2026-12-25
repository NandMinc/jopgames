# JMdict, turned into a database of playable words. Rebuilt only when the script changes.
FROM node:24-alpine AS dictionary
WORKDIR /app
COPY package.json ./
COPY site/kana.js site/
COPY scripts scripts
RUN node --disable-warning=ExperimentalWarning scripts/build-dictionary.js /dictionary.db

FROM node:24-alpine
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4690 DICTIONARY=/app/dictionary.db
WORKDIR /app
COPY --from=dictionary /dictionary.db ./
COPY package.json ./
COPY server server
COPY games games
COPY site site
# Nothing is ever written, so the host can run it read-only, as 568:568
USER 568:568
EXPOSE 4690
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/healthz`).then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "--disable-warning=ExperimentalWarning", "server/server.js"]
