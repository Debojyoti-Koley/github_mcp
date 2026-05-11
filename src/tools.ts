// src/tools.ts
// Tool schemas (Zod) and response formatters.
// Keeping these separate from index.ts makes testing and future expansion easy.

import { z } from "zod";
import type { GitHubClient } from "./github.js";

// ─── Schemas ────────────────────────────────────────────────────────────────

export const searchReposSchema = {
  query: z.string().describe("Search keywords, e.g. 'react hooks state management'"),
  limit: z.number().int().min(1).max(10).optional().default(5)
    .describe("Max repos to return (1–10, default 5)"),
};

export const getIssuesSchema = {
  owner: z.string().regex(/^[a-zA-Z0-9._-]+$/, "Invalid owner format").describe("Repository owner, e.g. 'facebook'"),
  repo: z.string().regex(/^[a-zA-Z0-9._-]+$/, "Invalid repo format").describe("Repository name, e.g. 'react'"),
  state: z.enum(["open", "closed", "all"]).optional().default("open")
    .describe("Filter by issue state"),
  limit: z.number().int().min(1).max(25).optional().default(10)
    .describe("Max issues to return (1–25, default 10)"),
};

export const getReadmeSchema = {
  owner: z.string().regex(/^[a-zA-Z0-9._-]+$/, "Invalid owner format").describe("Repository owner"),
  repo: z.string().regex(/^[a-zA-Z0-9._-]+$/, "Invalid repo format").describe("Repository name"),
};

// ─── Handlers ────────────────────────────────────────────────────────────────

export async function handleSearchRepos(
  args: { query: string; limit?: number },
  github: GitHubClient
): Promise<string> {
  const repos = await github.searchRepos(args.query, args.limit ?? 5);

  if (repos.length === 0) {
    return `No repositories found for query: "${args.query}"`;
  }

  const lines = repos.map((r, i) =>
    [
      `${i + 1}. ${r.full_name}`,
      `   Stars: ${r.stargazers_count.toLocaleString()} | Language: ${r.language ?? "unknown"} | Open issues: ${r.open_issues_count}`,
      `   ${r.description ?? "No description"}`,
      `   ${r.html_url}`,
    ].join("\n")
  );

  return `Found ${repos.length} repositories for "${args.query}":\n\n${lines.join("\n\n")}`;
}

export async function handleGetIssues(
  args: { owner: string; repo: string; state?: "open" | "closed" | "all"; limit?: number },
  github: GitHubClient
): Promise<string> {
  const issues = await github.getIssues(
    args.owner,
    args.repo,
    args.state ?? "open",
    args.limit ?? 10
  );

  if (issues.length === 0) {
    return `No ${args.state ?? "open"} issues found in ${args.owner}/${args.repo}`;
  }

  const lines = issues.map((issue) => {
    const labels = issue.labels.map((l) => l.name).join(", ") || "none";
    return [
      `#${issue.number}: ${issue.title}`,
      `   State: ${issue.state} | Labels: ${labels}`,
      `   Opened by @${issue.user.login} on ${new Date(issue.created_at).toDateString()}`,
      `   ${issue.html_url}`,
    ].join("\n");
  });

  return `${issues.length} ${args.state ?? "open"} issues in ${args.owner}/${args.repo}:\n\n${lines.join("\n\n")}`;
}

export async function handleGetReadme(
  args: { owner: string; repo: string },
  github: GitHubClient
): Promise<string> {
  const readme = await github.getReadme(args.owner, args.repo);

  // Truncate very long READMEs — LLM context has limits
  const MAX_CHARS = 8000;
  const truncated = readme.length > MAX_CHARS
    ? readme.slice(0, MAX_CHARS) + `\n\n[...truncated — ${readme.length - MAX_CHARS} more characters]`
    : readme;

  return `README for ${args.owner}/${args.repo}:\n\n${truncated}`;
}
