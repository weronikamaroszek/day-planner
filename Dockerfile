# One image: the built frontend is served by Spring Boot on the same address as /api.
FROM node:22-alpine AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /app
COPY backend/pom.xml .
COPY backend/src ./src
COPY --from=frontend /frontend/dist ./src/main/resources/static
# Tests run before merging; skipping them here keeps hosting build time low.
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=backend /app/target/backend-0.1.0-SNAPSHOT.jar app.jar
USER 10001:10001
EXPOSE 8080
# Sized for small (about 512 MB) instances.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=70", "-XX:+UseSerialGC", "-Xss512k", "-XX:TieredStopAtLevel=1", "-jar", "app.jar"]
