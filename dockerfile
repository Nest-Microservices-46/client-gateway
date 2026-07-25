FROM node:21-alpine3.19

# La imagen base no incluye pnpm. Corepack viene con Node y lo instala sin bajar nada global.
# La versión se fija a la major que generó el pnpm-lock.yaml (lockfileVersion 9.0).
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable && corepack prepare pnpm@10.32.1 --activate

WORKDIR /usr/src/app

COPY package*.json ./
COPY pnpm-lock.yaml ./

RUN pnpm install --frozen-lockfile

COPY . .

EXPOSE 3001

CMD ["pnpm", "start:dev"]
