FROM node:22-alpine
WORKDIR /app
COPY public ./public
COPY package*.json ./
RUN npm ci --omit=dev
COPY server.js game-settings.js host-auth.js party.js scenarios.js songs.json bots.js ./
RUN mkdir /data && chown node:node /data
ENV DATA_DIR=/data PORT=3000
USER node
EXPOSE 3000
CMD ["node","server.js"]
