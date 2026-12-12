FROM maven:3.9.11-eclipse-temurin-21 AS build
ENV MAVEN_OPTS="-Xms64m -Xmx512m -XX:MaxMetaspaceSize=256m -XX:ActiveProcessorCount=2"
WORKDIR /workspace
COPY pom.xml ./pom.xml
COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg curl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /workspace/target/*.jar /app/app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
