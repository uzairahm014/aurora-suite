# Aurora signer — Node + zsign
FROM node:20-bookworm-slim AS zsign-build
RUN apt-get update && apt-get install -y --no-install-recommends \
      git cmake make g++ libssl-dev ca-certificates \
    && rm -rf /var/lib/apt/lists/*
RUN git clone --depth 1 https://github.com/zhlynn/zsign.git /src/zsign \
    && cd /src/zsign && mkdir build && cd build \
    && cmake .. -DCMAKE_BUILD_TYPE=Release && make -j"$(nproc)" \
    && cp zsign /usr/local/bin/zsign

FROM node:20-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
      libssl3 zip unzip ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*
COPY --from=zsign-build /usr/local/bin/zsign /usr/local/bin/zsign
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
ENV NODE_ENV=production PORT=8787 DATA_DIR=/data PUBLIC_BASE_URL=http://127.0.0.1:8787
RUN mkdir -p /data
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:8787/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
