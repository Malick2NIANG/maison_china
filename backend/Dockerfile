# Etape 1 : build Maven (tests unitaires executes ici : une image n'est construite que s'ils passent)
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package

# Etape 2 : image d'execution
FROM eclipse-temurin:17-jre
WORKDIR /app
RUN groupadd --system maisonchine && useradd --system --gid maisonchine --no-create-home maisonchine \
 && mkdir -p /app/donnees/photos && chown -R maisonchine:maisonchine /app/donnees
ENV APP_PHOTOS_DOSSIER=/app/donnees/photos
VOLUME /app/donnees/photos
COPY --from=build --chown=maisonchine:maisonchine /app/target/backend-*.jar app.jar
USER maisonchine
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=60s --retries=4 \
  CMD curl -fsS http://localhost:8080/api/v1/health || exit 1
ENTRYPOINT ["java", "-jar", "app.jar"]
