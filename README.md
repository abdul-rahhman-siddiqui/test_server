# HTTP MCP Server

A simple HTTP-based Model Context Protocol (MCP) server with a greeting tool.

## Features

- HTTP-based MCP server
- Simple greeting tool
- Docker security test tool (integrated from original PerfAI MCP)
- Health check endpoint
- CORS enabled
- **Independent**: No external dependencies on other MCP files

## Installation

```bash
npm install
```

## Build

```bash
npm run build
```

## Run

```bash
npm start
```

## Usage

The server runs on `http://localhost:3001` (locally) or on Railway's assigned port (production) and provides:

- **Health Check**: `GET /health`
- **MCP Endpoint**: `POST /mcp`

## Railway Deployment

This project is configured for Railway deployment:

### Quick Deploy to Railway

1. **Install Railway CLI** (optional but recommended):
   ```bash
   npm install -g @railway/cli
   ```

2. **Deploy from current directory**:
   ```bash
   railway login
   railway init
   railway up
   ```

3. **Or deploy from GitHub**:
   - Push your code to GitHub
   - Connect your GitHub repository to Railway
   - Railway will automatically build and deploy

### Railway Configuration

- **Build Command**: `npm run build` (runs automatically via postinstall)
- **Start Command**: `npm start`
- **Health Check**: `/health` endpoint
- **Port**: Uses Railway's `PORT` environment variable
- **Node Version**: Automatically detected from package.json

### Environment Variables

Railway automatically provides:
- `PORT`: The port your app should listen on
- `NODE_ENV`: Set to "production"

### Local Development

For local development, the server runs on port 3001 by default.

### Available Tools

- `greet`: A simple greeting tool that says hello to a person
- `docker_test`: A Docker security test tool (integrated from original PerfAI MCP)

**Note**: The `docker_test` tool requires Docker to be available on the host system. This may not work in Railway's default environment. For production use, consider deploying to a platform that supports Docker or modify the tool to use alternative testing methods.

### Example MCP Requests

#### Greet Tool
```bash
curl -X POST http://localhost:3001/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "method": "tools/call",
    "params": {
      "name": "greet",
      "arguments": {
        "name": "World"
      }
    }
  }'
```

#### Docker Test Tool
```bash
curl -X POST http://localhost:3001/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "method": "tools/call",
    "params": {
      "name": "docker_test",
      "arguments": {
        "spec_url": "http://localhost:3000/swagger.json",
        "local_base_path": "http://localhost:3000",
        "api_id": "my-api",
        "org_id": "my-org",
        "access_token": "my-token"
      }
    }
  }'
```

**Note**: The `api_id`, `org_id`, and `access_token` parameters are optional and will use default test values if not provided.
