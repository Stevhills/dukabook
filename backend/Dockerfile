FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY settings.xml .
COPY pom.xml .
COPY src ./src
RUN mvn -s settings.xml package -DskipTests

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /app/target/dukabook-backend-1.0.0.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
