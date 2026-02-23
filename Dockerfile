FROM node:20

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm install

# Copy the rest of the app
COPY . .

# Generate Prisma client
RUN npx prisma generate

EXPOSE 3000

# Build and start at runtime when DB is available
CMD ["sh", "-c", "npx prisma db push && npm run build && npm start"]
