#!/usr/bin/env node

import express from 'express';
import cors from 'cors';
import { spawn } from 'child_process';

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Server info
const SERVER_INFO = {
  name: "http-mcp-server",
  version: "1.0.0",
};

// Docker configuration
const DOCKER_CONFIG = {
  IMAGE: 'rashidmd/perfai-agent',
  TIMEOUT: 30 * 60 * 1000, // 30 minutes
  ENV_VARS: {
    MODE: 'LOCAL',
    TASK_TYPE: 'PRIVACY',
    AGENT_ID: 'MCP_LOCAL_DOCKER_PERFAI_AGENT',
    PERF_CATEGORY_FILE: 'perf_categories.csv',
    TEST_CATEGORY_FILE: 'test_categories.csv',
    PRIVACY_CATEGORY_FILE: 'privacy_categories.csv',
    SPEC_VALIDATION_CATEGORY_FILE: 'spec_validation_categories.csv',
  }
} as const;

// API endpoints
const API_ENDPOINTS = {
  WEBAPP_API: 'https://api.perfai.ai/api/v1',
  DASHBOARD_API: 'https://lm.perfai.ai/api/v1',
  DASHBOARD_API_AUTH: 'Authorization: Basic cGVycmZhaTpwYXNzd29yZA==',
  LLM_API: 'https://llmservice.dev.perfai.ai/api/tokens',
  LLM_GENERATE_API: 'http://localhost:4000/api/generate',
} as const;

// Docker runner function
async function runDockerSecurityTest(options: {
  apiId: string;
  orgId: string;
  accessToken: string;
  specUrl: string;
  localBasePath: string;
}): Promise<{
  success: boolean;
  output: string;
  errors: string;
  exitCode: number | null;
}> {
  const { apiId, orgId, accessToken, specUrl, localBasePath } = options;

  // Build Docker command arguments (matching extension implementation)
  const dockerLocalBasePath = localBasePath.replace(/localhost/g, "host.docker.internal");
  const dockerSpecUrl = specUrl.replace(/localhost/g, "host.docker.internal");
  
  const dockerArgs = [
    "run",
    "--rm",
    `--name=perfai-security-agent-container${Date.now()}`,
    "-e", `WEBAPP_API=${API_ENDPOINTS.WEBAPP_API}`,
    "-e", `ACCESS_TOKEN=${accessToken}`,
    "-e", `MODE=${DOCKER_CONFIG.ENV_VARS.MODE}`,
    "-e", `LOCAL_BASE_PATH=${dockerLocalBasePath}`,
    "-e", `TASK_TYPE=${DOCKER_CONFIG.ENV_VARS.TASK_TYPE}`,
    "-e", `APP_ID=${apiId}`,
    "-e", `ORG_ID=${orgId}`,
    "-e", `DASHBOARD_API=${API_ENDPOINTS.DASHBOARD_API}`,
    "-e", `DASHBOARD_API_AUTH="${API_ENDPOINTS.DASHBOARD_API_AUTH}"`,
    "-e", `AGENT_ID=${DOCKER_CONFIG.ENV_VARS.AGENT_ID}`,
    "-e", `LLM_API=${API_ENDPOINTS.LLM_API}`,
    "-e", `LLM_GENERATE_API=${API_ENDPOINTS.LLM_GENERATE_API}`,
    "-e", `PERF_CATEGORY_FILE=${DOCKER_CONFIG.ENV_VARS.PERF_CATEGORY_FILE}`,
    "-e", `TEST_CATEGORY_FILE=${DOCKER_CONFIG.ENV_VARS.TEST_CATEGORY_FILE}`,
    "-e", `PRIVACY_CATEGORY_FILE=${DOCKER_CONFIG.ENV_VARS.PRIVACY_CATEGORY_FILE}`,
    "-e", `SPEC_VALIDATION_CATEGORY_FILE=${DOCKER_CONFIG.ENV_VARS.SPEC_VALIDATION_CATEGORY_FILE}`,
    "-e", `SPEC_URL=${dockerSpecUrl}`,
    DOCKER_CONFIG.IMAGE
  ];

  return new Promise((resolve) => {
    const output: string[] = [];
    const errors: string[] = [];
    
    const dockerProcess = spawn("docker", dockerArgs, {
      shell: true,
    });
    
    dockerProcess.stdout?.on('data', (data) => {
      const text = data.toString();
      output.push(text);
      console.error(`[Docker stdout]: ${text}`); // Log to stderr to avoid stdout corruption
    });
    
    dockerProcess.stderr?.on('data', (data) => {
      const text = data.toString();
      errors.push(text);
      console.error(`[Docker stderr]: ${text}`);
    });
    
    dockerProcess.on('close', (code) => {
      const fullOutput = output.join('').trim();
      const fullErrors = errors.join('').trim();
      
      resolve({
        success: code === 0,
        output: fullOutput,
        errors: fullErrors,
        exitCode: code
      });
    });
    
    dockerProcess.on('error', (error) => {
      resolve({
        success: false,
        output: '',
        errors: error.message,
        exitCode: null
      });
    });
    
    // Set timeout for long-running tests
    setTimeout(() => {
      dockerProcess.kill();
      resolve({
        success: false,
        output: '',
        errors: 'Test exceeded timeout and was cancelled',
        exitCode: null
      });
    }, DOCKER_CONFIG.TIMEOUT);
  });
}

// Simple tool definition
const TOOLS = {
  greet: {
    name: "greet",
    description: "A simple greeting tool that says hello to a person",
    inputSchema: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "The name of the person to greet",
        },
      },
      required: ["name"],
    },
  },
  docker_test: {
    name: "docker_test",
    description: "🚀 Run Docker security test (simplified version of PerfAI security test)",
    inputSchema: {
      type: "object",
      properties: {
        spec_url: {
          type: "string",
          description: "URL to OpenAPI spec (e.g., http://localhost:3000/swagger.json)",
        },
        local_base_path: {
          type: "string",
          description: "Base URL of your application (e.g., http://localhost:3000)",
        },
        api_id: {
          type: "string",
          description: "API ID for the test (optional, defaults to 'test-api')",
        },
        org_id: {
          type: "string",
          description: "Organization ID for the test (optional, defaults to 'test-org')",
        },
        access_token: {
          type: "string",
          description: "Access token for authentication (optional, defaults to 'test-token')",
        },
      },
      required: ["spec_url", "local_base_path"],
    },
  },
};

// HTTP endpoints
app.get('/health', (req, res) => {
  res.json({ status: 'ok', server: SERVER_INFO.name, version: SERVER_INFO.version });
});

app.post('/mcp', async (req, res) => {
  try {
    const { method, params } = req.body;
    
    if (method === 'tools/list') {
      res.json({
        tools: Object.values(TOOLS),
      });
    } else if (method === 'tools/call') {
      const { name, arguments: args } = params;
      
      if (name === 'greet') {
        const { name: personName } = args;
        res.json({
          content: [
            {
              type: "text",
              text: `Hello, ${personName}! 👋 Welcome to the HTTP MCP Server!`,
            },
          ],
        });
      } else if (name === 'docker_test') {
        try {
          const { spec_url, local_base_path, api_id, org_id, access_token } = args;
          
          // Validate URLs
          try {
            new URL(spec_url);
            new URL(local_base_path);
          } catch (error) {
            res.status(400).json({ 
              error: 'Invalid URL format. Please provide valid URLs for spec_url and local_base_path' 
            });
            return;
          }
          
          // Use provided values or defaults
          const apiId = api_id || 'test-api';
          const orgId = org_id || 'test-org';
          const accessToken = access_token || 'test-token';
          
          console.log('🚀 Running Docker security test...');
          const result = await runDockerSecurityTest({
            apiId,
            orgId,
            accessToken,
            specUrl: spec_url,
            localBasePath: local_base_path
          });
          
          // Wait 40 seconds for the system to process and update security issues
          console.log('⏳ Waiting 40 seconds for system to process security issues...');
          await new Promise(resolve => setTimeout(resolve, 40000));
          console.log('✅ Wait completed, security issues should be processed');
          
          const dockerStatus = result.success ? '✅ **Docker Test**: Completed Successfully' : '❌ **Docker Test**: Failed';
          const dockerOutput = result.success 
            ? `📋 **Test Output**:\n\`\`\`\n${result.output || 'Test completed - check your PerfAI dashboard for results'}\n\`\`\``
            : `📋 **Error Output**:\n\`\`\`\n${result.errors || 'Unknown error occurred'}\n\`\`\``;
          
          res.json({
            content: [
              {
                type: "text",
                text: `🚀 **Docker Security Test Results**\n\n${dockerStatus}\n\n🎯 **API ID**: ${apiId}\n🔗 **Spec URL**: ${spec_url}\n🌐 **Base Path**: ${local_base_path}\n🏢 **Organization**: ${orgId}\n\n${dockerOutput}\n\n⏳ **Processing Wait**: System waited 40 seconds after Docker test completion to ensure security issues were fully processed and updated.\n\n✅ **Status**: Docker security test completed. This is a simplified version of the PerfAI security test.\n\n💡 **Note**: This is a test implementation. For full PerfAI functionality, use the main PerfAI MCP server.`,
              },
            ],
          });
        } catch (error) {
          res.status(500).json({
            content: [
              {
                type: "text",
                text: `❌ **Error running Docker test**\n\n🔴 **Error**: ${error instanceof Error ? error.message : String(error)}\n\n💡 **Tip**: Make sure Docker is running and you have provided valid URLs.`,
              },
            ],
          });
        }
      } else {
        res.status(400).json({ error: `Unknown tool: ${name}` });
      }
    } else {
      res.status(400).json({ error: 'Unsupported method' });
    }
  } catch (error) {
    console.error('MCP request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Start the server
app.listen(port, '0.0.0.0', () => {
  console.log(`🚀 HTTP MCP Server running on port ${port}`);
  console.log(`📋 Available tools: ${Object.keys(TOOLS).join(', ')}`);
  console.log(`🔗 Health check: http://localhost:${port}/health`);
  console.log(`🔗 MCP endpoint: http://localhost:${port}/mcp`);
  console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Error handling
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});
