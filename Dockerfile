FROM node:22-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM ruby:3.4-bookworm AS gems
WORKDIR /app/backend
COPY backend/Gemfile backend/Gemfile.lock ./
RUN gem install bundler -v 2.6.9 --no-document && BUNDLE_FROZEN=true bundle _2.6.9_ install

FROM ruby:3.4-slim-bookworm
ENV RACK_ENV=production PORT=10000
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --no-create-home ruby-survivors
COPY --from=frontend /usr/local/bin/node /usr/local/bin/node
COPY --from=gems /usr/local/bundle /usr/local/bundle
COPY backend/*.rb backend/config.ru backend/replay.cjs backend/Gemfile backend/Gemfile.lock ./backend/
COPY --from=frontend /app/frontend/dist ./frontend/dist
COPY --from=frontend /app/backend/build ./backend/build
COPY frontend/src/game/rules.json ./frontend/src/game/rules.json
WORKDIR /app/backend
USER ruby-survivors
EXPOSE 10000
CMD ["bundle", "exec", "puma", "-C", "puma.rb"]
