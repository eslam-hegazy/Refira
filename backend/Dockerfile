FROM maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S refira && adduser -S refira -G refira \
    && mkdir -p /app/uploads/receipts /app/uploads/clinic-photos /app/uploads/verification-docs \
    && chown -R refira:refira /app/uploads
COPY --from=build /app/target/*.jar app.jar
USER refira
EXPOSE 8081
ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=72.0", "-XX:+ExitOnOutOfMemoryError", "-jar", "app.jar"]
