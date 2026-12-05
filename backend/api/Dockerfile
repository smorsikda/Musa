FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY frontend/mobile/package.json ./frontend/mobile/package.json
COPY backend/api/package.json ./backend/api/package.json
RUN npm ci --omit=dev --workspace @musa/api --include-workspace-root=false
COPY backend/api ./backend/api
USER node
EXPOSE 4000
CMD ["npm", "--workspace", "@musa/api", "run", "start"]
