# WALLIT 배포용 이미지. 데이터베이스(SQLite)와 올린 파일은 /app/storage 에 둔다.
FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NODE_ENV=production DATABASE_URL=file:./storage/wallit.db
RUN mkdir -p storage/uploads && npx drizzle-kit push --force && npm run build
EXPOSE 3000
# 켜질 때 테이블을 맞추고, 비어 있으면 예시 데이터를 넣는다
CMD ["npm", "run", "start:prod"]
