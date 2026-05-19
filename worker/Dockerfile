FROM node:20-slim
WORKDIR /app
RUN npm install axios crypto
COPY oracle.js .
CMD ["node", "oracle.js"]
