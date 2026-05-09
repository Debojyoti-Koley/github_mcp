# github-mcp-server

An MCP server that gives Claude direct access to the GitHub API.

## Tools

| Tool | What it does |
|------|-------------|
| `search_repos` | Search GitHub repos by keyword — returns names, stars, language, URLs |
| `get_issues` | List open/closed issues for any public repo |
| `get_readme` | Fetch and decode a repo's README |

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Build
npm run build

# 3. (Optional) Get a GitHub Personal Access Token
#    https://github.com/settings/tokens
#    Gives you 5000 req/hr instead of 60 req/hr unauthenticated
```

## Connect to Claude Desktop

Add this to your Claude Desktop config file:

**Mac:** `~/Library/Application Support/Claude/claude_desktop_config.json`  
**Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "github": {
      "command": "node",
      "args": ["/absolute/path/to/github-mcp/dist/index.js"],
      "env": {
        "GITHUB_TOKEN": "your_token_here"
      }
    }
  }
}
```

Restart Claude Desktop. You should see a hammer icon — click it to verify your tools appear.

## Test with the MCP Inspector

```bash
npm run inspect
```

Opens a visual UI at `http://localhost:5173` where you can call each tool manually and see raw responses. Extremely useful for debugging before connecting to Claude.

## Example prompts to try with Claude

- *"Search GitHub for the best TypeScript ORM libraries"*
- *"What are the open bugs in facebook/react?"*
- *"Summarise what the vercel/next.js repo is about"*
- *"Find repos about RAG with more than 1000 stars"*

## Project structure

```
github-mcp/
├── src/
│   ├── index.ts      ← MCP server setup + tool registration
│   ├── tools.ts      ← Zod schemas + handler functions
│   └── github.ts     ← GitHub REST API client
├── dist/             ← compiled output (git-ignored)
├── package.json
└── tsconfig.json
```

## Gotchas worth knowing

- **stdout is sacred.** MCP communicates over stdio — never `console.log()` in server code. Use `console.error()` for debug output only.
- **Rate limits.** Without a token you get 60 requests/hr. With a token: 5000/hr. Always set `GITHUB_TOKEN`.
- **README truncation.** Very long READMEs are truncated at 8000 chars to avoid blowing the LLM context. Adjust `MAX_CHARS` in `tools.ts` if needed.
- **Private repos.** Works with private repos if your token has `repo` scope.
