# Stage 1: Build the frontend and backend
FROM node:22-alpine AS builder

WORKDIR /app

# Copy dependency manifests
COPY package*.json ./

# Install all dependencies (including devDependencies for building)
RUN npm ci

# Copy the rest of the application files
COPY . .

# Build Vite frontend and esbuild backend bundle
RUN npm run build

# Stage 2: Production image
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3077

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production

# Copy built assets and server bundle from builder stage
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public

# Expose port
EXPOSE 3077

# Define volume points for database and media uploads
VOLUME ["/app/public/uploads"]

# Run the backend server
CMD ["node", "dist/server.cjs"]
