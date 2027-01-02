# api-sim/api - the api app. The build context is the APP ROOT (the folder holding the one package.json and
# package-lock.json), not this folder:
#
#   docker build -f be/apps/api/Dockerfile -t api-sim/api:<tag> .
#
# It follows the image canon and diverges from it nowhere. Credentials are mounted at run time and never enter the image.

FROM node:26.15.1-alpine3.24@sha256:dd6f241b9c59c6b93629e3b597f4581a834bce342b9834a68cd6cb264abe113f AS manifests
WORKDIR /app
COPY package.json package-lock.json ./
COPY fe fe
RUN find fe -type f ! -name package.json -delete

FROM node:26.15.1-alpine3.24@sha256:dd6f241b9c59c6b93629e3b597f4581a834bce342b9834a68cd6cb264abe113f AS build
WORKDIR /app
COPY --from=manifests /app ./
RUN npm ci --ignore-scripts

COPY turbo.json ./
COPY be/tsconfig.json be/tsconfig.build.json be/
COPY be/src be/src
COPY be/apps/api be/apps/api
COPY hfs.json hfs.json
RUN npm run build:be

FROM node:26.15.1-alpine3.24@sha256:dd6f241b9c59c6b93629e3b597f4581a834bce342b9834a68cd6cb264abe113f AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY --from=manifests /app ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

COPY --from=build /app/be/dist be/dist
# The simulator's state (.sim) is a volume the app user writes.
RUN mkdir -p /app/.sim && chown node:node /app/.sim

USER node
# The api, and one port for each simulated vendor (SIM_VENDOR_BASE_PORT and the four after it).
EXPOSE 3000 4911-4926
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "be/dist/apps/api/src/main.js"]
