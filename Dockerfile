FROM ghcr.io/jdx/mise:2026.11.14-debian AS mise-builder
WORKDIR /app

FROM mise-builder AS rust-chef
ENV MISE_ENV=docker
ENV MISE_ENABLE_TOOLS=rust,github:LukeMathWalker/cargo-chef
RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential pkg-config xz-utils \
    && rm -rf /var/lib/apt/lists/*
COPY mise.toml mise.docker.toml rust-toolchain.toml ./
RUN mise trust --all && mise install

FROM rust-chef AS rust-planner
COPY . .
RUN mise exec -- cargo chef prepare --recipe-path recipe.json

FROM rust-chef AS rust-builder
COPY --from=rust-planner /app/recipe.json recipe.json
RUN mise exec -- cargo chef cook --locked --release --recipe-path recipe.json \
    -p securitydept-server -p securitydept-cli
COPY . .
RUN mise exec -- cargo build --locked --release -p securitydept-server -p securitydept-cli

FROM mise-builder AS webui-builder
ENV MISE_ENABLE_TOOLS=node,pnpm
ENV PNPM_HOME="/pnpm"
COPY mise.toml package.json ./
RUN mise trust --all && mise install
COPY . .
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    mise exec -- pnpm install --frozen-lockfile --ignore-scripts
RUN mise exec -- pnpm stage:webui

FROM debian:trixie-slim AS runtime
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=rust-builder /app/target/release/securitydept-server /app/securitydept-server
COPY --from=rust-builder /app/target/release/securitydept-cli /app/securitydept-cli
COPY --from=webui-builder /app/webui /app/webui
RUN mkdir /app/data
CMD ["/app/securitydept-server"]
