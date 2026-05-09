// src/github.ts
// A minimal GitHub REST API client.
// No SDK dependency needed — fetch is built into Node 18+.

const BASE = "https://api.github.com";

export interface GitHubRepo {
  full_name: string;
  description: string | null;
  stargazers_count: number;
  language: string | null;
  html_url: string;
  open_issues_count: number;
}

export interface GitHubIssue {
  number: number;
  title: string;
  state: string;
  html_url: string;
  user: { login: string };
  created_at: string;
  labels: { name: string }[];
  body: string | null;
}

export interface GitHubReadme {
  content: string; // base64-encoded by GitHub
  encoding: string;
}

export class GitHubClient {
  private headers: Record<string, string>;

  constructor(token?: string) {
    this.headers = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "github-mcp-server/1.0",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  private async get<T>(path: string, params?: Record<string, string>): Promise<T> {
    const url = new URL(`${BASE}${path}`);
    if (params) {
      Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    }

    const res = await fetch(url.toString(), { headers: this.headers });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`GitHub API error ${res.status}: ${err}`);
    }

    return res.json() as Promise<T>;
  }

  // Search repositories by keyword
  async searchRepos(query: string, perPage = 5): Promise<GitHubRepo[]> {
    const data = await this.get<{ items: GitHubRepo[] }>("/search/repositories", {
      q: query,
      per_page: String(perPage),
      sort: "stars",
    });
    return data.items;
  }

  // List issues for owner/repo
  async getIssues(
    owner: string,
    repo: string,
    state: "open" | "closed" | "all" = "open",
    perPage = 10
  ): Promise<GitHubIssue[]> {
    return this.get<GitHubIssue[]>(`/repos/${owner}/${repo}/issues`, {
      state,
      per_page: String(perPage),
    });
  }

  // Fetch and decode the README for owner/repo
  async getReadme(owner: string, repo: string): Promise<string> {
    const data = await this.get<GitHubReadme>(`/repos/${owner}/${repo}/readme`);
    // GitHub returns content as base64 with newlines — strip them before decoding
    const clean = data.content.replace(/\n/g, "");
    return Buffer.from(clean, "base64").toString("utf-8");
  }
}
