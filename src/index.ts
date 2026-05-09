#!/usr/bin/env node
// src/index.ts
// Entry point: creates the MCP server, registers all tools, connects via stdio.
// stdio transport is perfect for local use with Claude Desktop / claude CLI.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { GitHubClient } from "./github.js";
import {
  searchReposSchema,
  getIssuesSchema,
  getReadmeSchema,
  handleSearchRepos,
  handleGetIssues,
  handleGetReadme,
} from "./tools.js";

// ─── Setup ──────────────────────────────────────────────────────────────────

// Token is optional — unauthenticated calls work but hit rate limits faster.
// Set GITHUB_TOKEN in your environment or Claude Desktop config.
const github = new GitHubClient(process.env.GITHUB_TOKEN);

const server = new McpServer({
  name: "github-mcp-server",
  version: "1.0.0",
});

// ─── Tool: search_repos ──────────────────────────────────────────────────────

server.tool(
  "search_repos",
  "Search GitHub repositories by keyword. Returns repo names, star counts, languages, and URLs.",
  searchReposSchema,
  async (args) => {
    try {
      const text = await handleSearchRepos(args, github);
      return { content: [{ type: "text", text }] };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error searching repos: ${(err as Error).message}` }],
        isError: true,
      };
    }
  }
);

// ─── Tool: get_issues ────────────────────────────────────────────────────────

server.tool(
  "get_issues",
  "List issues for a GitHub repository. Supports filtering by state (open/closed/all).",
  getIssuesSchema,
  async (args) => {
    try {
      const text = await handleGetIssues(args, github);
      return { content: [{ type: "text", text }] };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error fetching issues: ${(err as Error).message}` }],
        isError: true,
      };
    }
  }
);

// ─── Tool: get_readme ────────────────────────────────────────────────────────

server.tool(
  "get_readme",
  "Fetch and decode the README for a GitHub repository. Great for summarising what a project does.",
  getReadmeSchema,
  async (args) => {
    try {
      const text = await handleGetReadme(args, github);
      return { content: [{ type: "text", text }] };
    } catch (err) {
      return {
        content: [{ type: "text", text: `Error fetching README: ${(err as Error).message}` }],
        isError: true,
      };
    }
  }
);

// ─── Connect ─────────────────────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Note: don't console.log here — stdout is reserved for MCP protocol messages.
  // Use stderr for any debug output: console.error("Server started");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
