# Domain Monitor MCP Server

<!-- bmc:front -->
<p align="center"><a href="https://buymeacoffee.com/dayongfan"><img src="https://img.buymeacoffee.com/button-api/?text=Buy%20me%20a%20coffee&amp;emoji=&amp;slug=dayongfan&amp;button_colour=FFDD00&amp;font_colour=000000&amp;font_family=Cookie&amp;outline_colour=000000&amp;coffee_colour=ffffff" alt="Buy me a coffee"></a></p>
<!-- /bmc:front -->

[![CI](https://github.com/iPythoning/domain-monitor-mcp-server/actions/workflows/ci.yml/badge.svg)](https://github.com/iPythoning/domain-monitor-mcp-server/actions/workflows/ci.yml)
[![Glama Score](https://glama.ai/mcp/servers/iPythoning/domain-monitor-mcp-server/badges/score.svg)](https://glama.ai/mcp/servers/iPythoning/domain-monitor-mcp-server)
[![smithery badge](https://smithery.ai/badge/domain-monitor-mcp-server)](https://smithery.ai/server/domain-monitor-mcp-server)
[![License: MIT + No Claude](https://img.shields.io/badge/license-MIT%20%2B%20No%20Claude-yellow.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](https://nodejs.org)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-ipythoning-domain-monitor-mcp-server-48496711/badge.svg)](https://www.tensorblock.co/mcp/servers/github-ipythoning-domain-monitor-mcp-server-48496711)


MCP (Model Context Protocol) server for domain monitoring. Check WHOIS registration expiry via RDAP and SSL/TLS certificate expiry via crt.sh Certificate Transparency logs — **zero API keys, zero signup required**.

## Why

SSL certificates expire silently and take down production services. WHOIS registration expiry can lose your domain. This MCP server lets AI assistants (Claude Desktop, Claude Code, Cursor, Windsurf) proactively check domain health before it becomes an incident — no external monitoring dashboard needed, just ask your AI.

## Tools

### `domain_check` — Check Single Domain

Check WHOIS registration expiry and SSL/TLS certificate expiry for one domain. Fetches WHOIS data via RDAP (free, no auth) and SSL data from crt.sh Certificate Transparency logs (free, no auth). URLs with protocols are auto-normalized (e.g., `https://www.example.com/path` → `example.com`).

**Input** (`domain_check`):
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `domain` | `string` | Yes | Domain or URL to check. Examples: `"example.com"`, `"https://www.github.com"` |

**Returns**: JSON object with:
- `domain` (string): Normalized domain name
- `whoisExpiry` (string | null): WHOIS registration expiration date (ISO 8601)
- `whoisDaysLeft` (number | null): Days until expiry (negative = expired)
- `sslExpiry` (string | null): SSL/TLS certificate expiration date (ISO 8601)
- `sslDaysLeft` (number | null): Days until SSL expiry (negative = expired)
- `sslIssuer` (string | null): Certificate issuer organization name

**LLM prompting hints**: Use when the user asks a targeted question about one domain — "is example.com expired?", "check github.com SSL", "when does my domain expire?". Prefer `domain_check` over `domain_check_batch` when checking ≤3 domains for readability.

<!-- bmc:middle -->
<p align="center"><a href="https://buymeacoffee.com/dayongfan"><img src="https://img.buymeacoffee.com/button-api/?text=Buy%20me%20a%20coffee&amp;emoji=&amp;slug=dayongfan&amp;button_colour=FFDD00&amp;font_colour=000000&amp;font_family=Cookie&amp;outline_colour=000000&amp;coffee_colour=ffffff" alt="Buy me a coffee"></a></p>
<!-- /bmc:middle -->

### `domain_check_batch` — Check Multiple Domains

Check multiple domains in parallel (up to 50) with configurable warning thresholds. Each domain returns a severity classification. Returns a summary with counts by status plus per-domain details.

**Input** (`domain_check_batch`):
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `domains` | `string[]` | Yes | — | List of domain names or URLs (1–50). URLs are auto-normalized. |
| `whoisWarnDays` | `number` | No | `30` | Days threshold for WHOIS warning (1–365) |
| `sslWarnDays` | `number` | No | `14` | Days threshold for SSL warning (1–365) |

**Severity classification** (per domain):
| Status | Meaning |
|--------|---------|
| `ok` | Both WHOIS and SSL have > threshold days remaining |
| `warning` | At least one expiry is within the warning threshold |
| `critical` | At least one expiry is within half the warning threshold |
| `expired` | At least one expiry date is in the past |
| `error` | Check failed for this domain (see `error` field) |

**Returns**: JSON object with `total`, `ok`, `warning`, `critical`, `expired`, `error` counts plus `results` array (each with `domain`, `status`, `whoisExpiry`, `whoisDaysLeft`, `sslExpiry`, `sslDaysLeft`, `sslIssuer`, `error`).

**LLM prompting hints**: Use for portfolio-wide health checks — "check all our domains", "find any domains expiring soon", "audit SSL certs across the company". Adjust `whoisWarnDays` and `sslWarnDays` based on user's renewal workflow (e.g., use `sslWarnDays=30` for enterprises with slow certificate renewal processes).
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

## Related

- **[Domain Expiry GitHub Action](https://github.com/iPythoning/domain-expiry-action)** — Automated domain expiry monitoring as a CI workflow. Runs on schedule, checks domains, opens GitHub Issues on warnings. Zero config, zero API keys.
- **[Domain Monitor Client](https://github.com/iPythoning/domain-monitor-client)** — Web dashboard for domain monitoring. Visual overview of all your domains' health status. Export to CSV.

## Development

```bash
npm install
npm run dev     # Watch mode
npm run build   # Production build
```

<!-- bmc:end -->
<p align="center"><a href="https://buymeacoffee.com/dayongfan"><img src="https://img.buymeacoffee.com/button-api/?text=Buy%20me%20a%20coffee&amp;emoji=&amp;slug=dayongfan&amp;button_colour=FFDD00&amp;font_colour=000000&amp;font_family=Cookie&amp;outline_colour=000000&amp;coffee_colour=ffffff" alt="Buy me a coffee"></a></p>
<!-- /bmc:end -->

## License

MIT with an additional No-Claude restriction. See [LICENSE](LICENSE). Versions published before this change remain available under the MIT License.
