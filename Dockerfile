ARG SOURCE_REPO=https://github.com/openagri-eu/openagri-userdashboard

FROM node:22.24.0 AS builder

# set working directory
WORKDIR /app

# add node_modules/bin to path
ENV PATH=/app/node_modules/.bin:$PATH

# install exactly the versions in package-lock.json, so every build is the same
COPY package.json package-lock.json /app/
RUN npm ci --no-audit --no-fund

COPY . /app

# The commit this image is built from (the image build passes it), built into the app for the version check.
ARG OPENAGRI_COMMIT=""
ENV VITE_APP_COMMIT=${OPENAGRI_COMMIT}

# build react app
RUN npm run build

# nginx
# A fixed nginx release (the one FMIS ran on 9 December 2026), so Dependabot proposes each new one as a pull request.
FROM nginx:1.31.10-alpine-slim
ARG SOURCE_REPO
LABEL org.opencontainers.image.source=${SOURCE_REPO}

# put app on webserver
COPY nginx/nginx.conf /etc/nginx/templates/default.conf.template
COPY nginx/server.conf /etc/nginx/nginx.conf
COPY --from=builder /app/dist/ /src/www/app/

# Optional settings must exist (even empty) so the nginx template gets a value for them;
# nginx would otherwise refuse to start on the unfilled ${...}. Set them when starting the container.
ENV VITE_MAPBOX_TOKEN="" VITE_DEMO_SIGN_IN="" VITE_RECAPTCHA_SITE_KEY="" VITE_DISABLE_SIGN_UP="" VITE_EVALUATION_NOTICE="" VITE_GA_MEASUREMENT_ID=""
