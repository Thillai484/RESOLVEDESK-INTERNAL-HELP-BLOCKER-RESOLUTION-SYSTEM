# syntax=docker/dockerfile:1

FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /app

COPY pom.xml .
RUN mvn dependency:go-offline -B

COPY src ./src
RUN mvn package -DskipTests -B

FROM eclipse-temurin:25-jre
WORKDIR /app

RUN mkdir -p /data/uploads
COPY --from=build /app/target/backend-1.0.0.jar app.jar

ENV PORT=8080
ENV APP_UPLOAD_DIR=/data/uploads
EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
