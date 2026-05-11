// src/github.ts
// A minimal GitHub REST API client.
// No SDK dependency needed — fetch is built into Node 18+.
const BASE = "https://api.github.com";
export class GitHubClient {
    headers;
    VALID_PATH_PATTERN = /^[a-zA-Z0-9._-]+$/;
    constructor(token) {
        this.headers = {
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "github-mcp-server/1.0",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };
    }
    validateRepoPath(owner, repo) {
        if (!this.VALID_PATH_PATTERN.test(owner)) {
            throw new Error(`Invalid owner format: '${owner}' must contain only alphanumeric characters, dots, hyphens, and underscores`);
        }
        if (!this.VALID_PATH_PATTERN.test(repo)) {
            throw new Error(`Invalid repo format: '${repo}' must contain only alphanumeric characters, dots, hyphens, and underscores`);
        }
    }
    async get(path, params) {
        const url = new URL(`${BASE}${path}`);
        if (params) {
            Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
        }
        const res = await fetch(url.toString(), { headers: this.headers });
        if (!res.ok) {
            const err = await res.text();
            throw new Error(`GitHub API error ${res.status}: ${err}`);
        }
        return res.json();
    }
    // Search repositories by keyword
    async searchRepos(query, perPage = 5) {
        if (!query || query.trim().length === 0) {
            throw new Error("Search query cannot be empty");
        }
        const data = await this.get("/search/repositories", {
            q: query,
            per_page: String(perPage),
            sort: "stars",
        });
        return data.items;
    }
    // List issues for owner/repo
    async getIssues(owner, repo, state = "open", perPage = 10) {
        this.validateRepoPath(owner, repo);
        return this.get(`/repos/${owner}/${repo}/issues`, {
            state,
            per_page: String(perPage),
        });
    }
    // Fetch and decode the README for owner/repo
    async getReadme(owner, repo) {
        this.validateRepoPath(owner, repo);
        const data = await this.get(`/repos/${owner}/${repo}/readme`);
        // GitHub returns content as base64 with newlines — strip them before decoding
        const clean = data.content.replace(/\n/g, "");
        try {
            return Buffer.from(clean, "base64").toString("utf-8");
        }
        catch (err) {
            throw new Error(`Failed to decode README: invalid base64 content from GitHub API`);
        }
    }
}
