# HTTP MCP Server

A simple HTTP-based Model Context Protocol (MCP) server with a greeting tool, designed for Railway deployment.

## Features

- HTTP-based MCP server
- Simple greeting tool
- Docker security test tool (integrated from original PerfAI MCP)
- Health check endpoint
- CORS enabled
- **Railway Ready**: Optimized for Railway deployment
- **Docker Support**: Containerized deployment option
- **Independent**: No external dependencies on other MCP files

## Deployment

### Railway Deployment

This server is configured for easy deployment on Railway:

1. **Connect your GitHub repository** to Railway
2. **Railway will automatically detect** the configuration
3. **Deploy** with zero configuration needed

### Docker Deployment

```bash
# Build the image
docker build -t http-mcp-server .

# Run the container
docker run -p 3001:3001 http-mcp-server
```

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

The server runs on `http://localhost:3001` and provides:

- **Health Check**: `GET /health`
- **MCP Endpoint**: `POST /mcp`

### Available Tools

- `greet`: A simple greeting tool that says hello to a person
- `docker_test`: A Docker security test tool (integrated from original PerfAI MCP)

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
