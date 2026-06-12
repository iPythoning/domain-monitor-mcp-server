# Domain Monitor MCP Server

[![iPythoning/domain-monitor-mcp-server MCP server](https://glama.ai/mcp/servers/iPythoning/domain-monitor-mcp-server/badges/score.svg)](https://glama.ai/mcp/servers/iPythoning/domain-monitor-mcp-server)
[![smithery badge](https://smithery.ai/badge/domain-monitor-mcp-server)](https://smithery.ai/server/domain-monitor-mcp-server)

MCP (Model Context Protocol) server for domain monitoring. Check WHOIS registration expiry via RDAP and SSL/TLS certificate expiry via crt.sh — **zero API keys required**.

## Tools

### `domain_check`

Check WHOIS + SSL expiry for a single domain.

```json
{
  "domain": "example.com"
}
```

### `domain_check_batch`

Check multiple domains in parallel with severity classification.

```json
{
  "domains": ["example.com", "github.com"],
  "whoisWarnDays": 30,
  "sslWarnDays": 14
}
```

## Usage

### Claude Code

```bash
claude mcp add domain-monitor -- npx domain-monitor-mcp-server
```

### Claude Desktop

```json
{
  "mcpServers": {
    "domain-monitor": {
      "command": "npx",
      "args": ["domain-monitor-mcp-server"]
    }
  }
}
```

### Manual

```bash
npx domain-monitor-mcp-server
```

## Data Sources

| Source | Protocol | Rate Limit | API Key |
|--------|----------|------------|---------|
| [rdap.org](https://rdap.org) | RDAP (WHOIS successor) | None documented | None |
| [crt.sh](https://crt.sh) | Certificate Transparency | ~10 req/s | None |

## Install

```bash
npm install -g domain-monitor-mcp-server
```

## Development

```bash
npm install
npm run dev     # Watch mode
npm run build   # Production build
```
