FROM node:22-bookworm

# Install system dependencies
RUN apt-get update && apt-get install -y \
  git \
  curl \
  jq \
  && rm -rf /var/lib/apt/lists/*

# Install GitHub CLI
RUN curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \
  | dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg \
  && echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
  | tee /etc/apt/sources.list.d/github-cli.list > /dev/null \
  && apt-get update && apt-get install -y gh \
  && rm -rf /var/lib/apt/lists/*

# Build-args for UID/GID alignment: sandcastle docker build-image
# defaults these to the host user's UID/GID so image-built files
# and bind-mounted files share an owner without runtime chown.
ARG AGENT_UID=1000
ARG AGENT_GID=1000

# Rename the base image's "node" user to "agent" and align UID/GID.
RUN groupmod -o -g $AGENT_GID node && usermod -o -u $AGENT_UID -g $AGENT_GID -d /home/agent -m -l agent node
USER ${AGENT_UID}:${AGENT_GID}

# Install Devin CLI. The published install script ends by running `devin
# setup`, an interactive wizard that fails without a TTY, so install straight
# from the release manifest instead (checksum-verified).
RUN MANIFEST=$(curl -fsSL https://static.devin.ai/cli/current/manifest.json) \
  && VERSION=$(echo "$MANIFEST" | jq -r '.version') \
  && URL=$(echo "$MANIFEST" | jq -r '.platforms["x86_64-unknown-linux"].url') \
  && SHA=$(echo "$MANIFEST" | jq -r '.platforms["x86_64-unknown-linux"].sha256') \
  && curl -fsSL "$URL" -o /tmp/devin.tar.gz \
  && echo "$SHA  /tmp/devin.tar.gz" | sha256sum -c - \
  && DEST=/home/agent/.local/share/devin/cli/_versions/$VERSION \
  && mkdir -p "$DEST" /home/agent/.local/bin \
  && tar xzf /tmp/devin.tar.gz -C "$DEST" \
  && ln -s "$DEST/bin/devin" /home/agent/.local/bin/devin \
  && rm /tmp/devin.tar.gz

# Add Devin to PATH
ENV PATH="/home/agent/.local/bin:$PATH"

WORKDIR /home/agent

# In worktree sandbox mode, Sandcastle bind-mounts the git worktree at /home/agent/workspace
# and overrides the working directory to /home/agent/workspace at container start.
# Structure your Dockerfile so that /home/agent/workspace can serve as the project root.
ENTRYPOINT ["sleep", "infinity"]
