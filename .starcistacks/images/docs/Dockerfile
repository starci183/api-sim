# The documentation site docs/guide (Nextra) as a service image, served at doc.api-sim.starci.org. Build context: the app root.
# The site is its own npm project, so only its own folder is copied. No secret and no build argument goes in.
FROM node:22.24.0-alpine3.24@sha256:c61d3350ca158f233d0089b94230c2225bbad04cf25d7c7b9f7dd1a113ff8a75 AS build
WORKDIR /app
COPY docs/guide/package.json docs/guide/package-lock.json docs/guide/
RUN cd docs/guide && npm ci
COPY docs/guide/ docs/guide/
RUN cd docs/guide && npm run build

FROM node:22.24.0-alpine3.24@sha256:c61d3350ca158f233d0089b94230c2225bbad04cf25d7c7b9f7dd1a113ff8a75 AS runtime
WORKDIR /site
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/docs/guide/.next/standalone ./
COPY --from=build --chown=node:node /app/docs/guide/.next/static ./.next/static
COPY --from=build --chown=node:node /app/docs/guide/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD ["node", "-e", "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "server.js"]
