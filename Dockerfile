FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY Front_End/src/stories.json Front_End/src/geo.js ./Front_End/src/
COPY Front_End/assets/*.mp3 Front_End/assets/mapa*.png ./Front_End/assets/
COPY Front_End/assets/fonts ./Front_End/assets/fonts
COPY web ./web
RUN node web/build.mjs && node --test web/tests/*.test.mjs

FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/web/dist ./dist
COPY web/server.mjs web/check-stack.mjs .
ENV NODE_ENV=production PORT=8080
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:8080/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node","server.mjs"]
