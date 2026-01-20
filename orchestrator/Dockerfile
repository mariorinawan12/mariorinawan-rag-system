FROM node:18



WORKDIR /app



# Copy package files

COPY package*.json ./



# Install dependencies

RUN npm install --production



# Copy app files

COPY . .



# Expose port

EXPOSE 3001



# Start app

CMD ["node", "server.js"]

