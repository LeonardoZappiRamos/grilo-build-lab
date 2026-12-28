FROM node:24-bookworm-slim

# Instala LuaJIT e compila lua-utf8 para o Path of Building headless no Linux
RUN apt-get update && apt-get install -y --no-install-recommends \
      luajit \
      luarocks \
      build-essential \
      libluajit-5.1-dev \
      ca-certificates \
    && luarocks --lua-version=5.1 install luautf8 \
    && apt-get purge -y build-essential libluajit-5.1-dev luarocks \
    && apt-get autoremove -y \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY . .

RUN mkdir -p /app/otimizador/pers

ENV NODE_ENV=production \
    PORTA=5173 \
    HOST=0.0.0.0 \
    LUAJIT=/usr/bin/luajit

EXPOSE 5173

VOLUME ["/app/otimizador/pers"]

CMD ["node", "scripts/servidor.mjs"]
