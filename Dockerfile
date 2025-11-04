# Simple Dockerfile for Railway deployment
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production || npm install --only=production

# Copy app source
COPY . .

# Expose (not required by Railway, but useful for local runs)
EXPOSE 3000

# Run the server (Railway sets PORT environment variable automatically)
CMD ["npm", "start"]
