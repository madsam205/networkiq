# NetworkIQ Frontend Dockerfile - Development Mode

FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package.json ./

# Install dependencies (with legacy peer deps to avoid conflicts)
RUN npm install --legacy-peer-deps

# Copy source code
COPY . .

# Expose port
EXPOSE 3000

# Set environment variable
ENV REACT_APP_API_URL=http://localhost:3001/api

# Start development server
CMD ["npm", "start"]
