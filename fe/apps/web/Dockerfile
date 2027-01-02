# api-sim/web - the web Next app (standalone output). The build context is the APP ROOT (the folder holding the one
# package.json and package-lock.json), not this folder:
#
#   docker build -f fe/apps/web/Dockerfile -t api-sim/web:<tag> .
#
# NEXT_PUBLIC_* values reach every browser by design and are inlined by the build; each has a local default. Run-time settings, read when a request comes:
# SIM_API_ORIGIN (the control API, default http://127.0.0.1:4901) and SIM_PUBLIC_HOST (one more Host name the web answers
# to, besides this computer's). No secret is built in.

FROM node:26.15.1-alpine3.24@sha256:dd6f241b9c59c6b93629e3b597f4581a834bce342b9834a68cd6cb264abe113f AS manifests
WORKDIR /app
COPY package.json package-lock.json ./
COPY fe fe
RUN find fe -type f ! -name package.json -delete

FROM node:26.15.1-alpine3.24@sha256:dd6f241b9c59c6b93629e3b597f4581a834bce342b9834a68cd6cb264abe113f AS build
WORKDIR /app
COPY --from=manifests /app ./
RUN npm ci --ignore-scripts

ARG NEXT_PUBLIC_SITE_URL=http://127.0.0.1:4900
ARG NEXT_PUBLIC_API_URL=http://127.0.0.1:4901
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_DOCS_URL=https://doc.api-sim.starci.org
ENV NEXT_PUBLIC_DOCS_URL=$NEXT_PUBLIC_DOCS_URL
ARG NEXT_PUBLIC_STATICS_URL=http://127.0.0.1:4993/api-sim-local/statics
ENV NEXT_PUBLIC_STATICS_URL=$NEXT_PUBLIC_STATICS_URL
# What the monitor of the pages tells with each error; without NEXT_PUBLIC_GLITCHTIP_DSN it sends nothing.
ARG NEXT_PUBLIC_APP_ENV=
ENV NEXT_PUBLIC_APP_ENV=$NEXT_PUBLIC_APP_ENV
ARG NEXT_PUBLIC_APP_BUILD_VERSION=
ENV NEXT_PUBLIC_APP_BUILD_VERSION=$NEXT_PUBLIC_APP_BUILD_VERSION
ARG NEXT_PUBLIC_APP_COMMIT=
ENV NEXT_PUBLIC_APP_COMMIT=$NEXT_PUBLIC_APP_COMMIT
ARG NEXT_PUBLIC_GLITCHTIP_DSN=
ENV NEXT_PUBLIC_GLITCHTIP_DSN=$NEXT_PUBLIC_GLITCHTIP_DSN
COPY turbo.json ./
COPY scripts scripts
COPY fe/tsconfig.json fe/tsconfig.json
COPY fe/apps/web fe/apps/web
COPY hfs.json hfs.json
RUN mkdir -p fe/apps/web/public
RUN npm run codegen --silent
RUN node_modules/.bin/turbo run build --filter=@api-sim/web

FROM node:26.15.1-alpine3.24@sha256:dd6f241b9c59c6b93629e3b597f4581a834bce342b9834a68cd6cb264abe113f AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=build --chown=node:node /app/fe/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /app/fe/apps/web/.next/static ./fe/apps/web/.next/static
COPY --from=build --chown=node:node /app/fe/apps/web/public ./fe/apps/web/public

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "fe/apps/web/server.js"]
