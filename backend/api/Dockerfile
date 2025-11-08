# Base image
FROM node:20-alpine AS base

WORKDIR /app

# Dependencies
FROM base AS dependencies

COPY package*.json ./
RUN npm install

# Development
FROM dependencies AS development

COPY . .

EXPOSE 4000

CMD ["npm", "run", "start:dev"]

# Build
FROM dependencies AS build

COPY . .

RUN npm run build

# Production
FROM base AS production

ENV NODE_ENV=production

COPY package*.json ./
RUN npm install --only=production && npm cache clean --force

COPY --from=build /app/dist ./dist

EXPOSE 4000

CMD ["node", "dist/main.js"]
