FROM node:22-bookworm-slim
WORKDIR /shop
ENV NEXT_TELEMETRY_DISABLED=1
RUN apt-get update && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY *.ts *.mjs tsconfig.json ./
COPY prisma ./prisma
COPY app ./app
RUN npx prisma generate && npm run build
RUN mkdir -p uploads && chown node uploads
COPY public ./public
COPY seed.cjs extras.cjs production-check.cjs charts.json ./
COPY catalog-release ./catalog-release
ENV NODE_ENV=production
USER node
CMD ["sh","-c","node production-check.cjs && ./node_modules/.bin/prisma migrate deploy && node seed.cjs && node catalog-release/import.cjs && exec ./node_modules/.bin/next start"]

