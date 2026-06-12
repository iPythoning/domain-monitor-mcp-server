#!/usr/bin/env node
/**
 * Domain Monitor MCP Server
 *
 * Provides tools to check domain WHOIS expiry via RDAP and SSL certificate
 * expiry via crt.sh Certificate Transparency logs. Zero API keys required.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { checkDomain, checkDomainBatch } from "./checker.js";

const server = new McpServer({
  name: "domain-monitor-mcp-server",
  version: "1.0.0",
});

// ── domain_check ────────────────────────────────────────────────────────────

const DomainCheckSchema = z
  .object({
    domain: z
      .string()
      .min(1, "Domain is required")
      .describe("Domain name to check (e.g., 'example.com', 'https://www.example.com')"),
  })
  .strict();

server.registerTool(
  "domain_check",
  {
    title: "Check Domain Expiry",
    description: `Check WHOIS registration expiry and SSL/TLS certificate expiry for a single domain.

Uses RDAP (free, no API key) for WHOIS data and crt.sh Certificate Transparency logs (free, no API key) for SSL certificate data.

Returns:
  - domain: Normalized domain name
  - whoisExpiry: WHOIS registration expiration date (ISO 8601)
  - whoisDaysLeft: Days until WHOIS expiry (negative if expired)
  - sslExpiry: SSL/TLS certificate expiration date (ISO 8601)
  - sslDaysLeft: Days until SSL expiry (negative if expired)
  - sslIssuer: Certificate issuer name

Examples:
  - "Check when example.com expires" → domain_check with domain="example.com"
  - "Is google.com SSL certificate still valid?" → domain_check with domain="google.com"
  - "Check https://www.github.com" → domain_check with domain="https://www.github.com" (URLs are auto-normalized)`,
    inputSchema: DomainCheckSchema,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  async ({ domain }) => {
    const result = await checkDomain(domain);
    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(result, null, 2),
        },
      ],
      structuredContent: result as unknown as Record<string, unknown>,
    };
  }
);

// ── domain_check_batch ──────────────────────────────────────────────────────

const DomainCheckBatchSchema = z
  .object({
    domains: z
      .array(z.string().min(1))
      .min(1, "At least one domain is required")
      .max(50, "Maximum 50 domains per batch")
      .describe("List of domain names to check"),
    whoisWarnDays: z
      .number()
      .int()
      .min(1)
      .max(365)
      .default(30)
      .describe("Days threshold for WHOIS warning status"),
    sslWarnDays: z
      .number()
      .int()
      .min(1)
      .max(365)
      .default(14)
      .describe("Days threshold for SSL warning status"),
  })
  .strict();

server.registerTool(
  "domain_check_batch",
  {
    title: "Batch Check Domain Expiry",
    description: `Check WHOIS and SSL expiry for multiple domains in parallel. Each domain gets a status:

  - "ok": Both WHOIS and SSL are fine (days > threshold)
  - "warning": At least one expiry is within the warning threshold
  - "critical": At least one expiry is within half the warning threshold
  - "expired": At least one expiry date has passed
  - "error": Check failed for this domain

Args:
  - domains (string[]): List of domains (1-50)
  - whoisWarnDays (number): Warning threshold for WHOIS (default: 30)
  - sslWarnDays (number): Warning threshold for SSL (default: 14)

Returns JSON array with domain, status, whoisExpiry, whoisDaysLeft, sslExpiry, sslDaysLeft, sslIssuer, and optional error field.

Examples:
  - "Check all our domains for expiry issues" → domain_check_batch with domains=["a.com","b.com"]
  - "Which of these domains have SSL certs expiring soon?" → domain_check_batch with sslWarnDays=30`,
    inputSchema: DomainCheckBatchSchema,
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  async ({ domains, whoisWarnDays, sslWarnDays }) => {
    const results = await checkDomainBatch(domains, whoisWarnDays, sslWarnDays);
    const summary = {
      total: results.length,
      ok: results.filter((r) => r.status === "ok").length,
      warning: results.filter((r) => r.status === "warning").length,
      critical: results.filter((r) => r.status === "critical").length,
      expired: results.filter((r) => r.status === "expired").length,
      error: results.filter((r) => r.status === "error").length,
      results,
    };
    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(summary, null, 2),
        },
      ],
      structuredContent: summary as unknown as Record<string, unknown>,
    };
  }
);

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // stderr is used for logging to avoid corrupting stdio MCP protocol
  console.error("Domain Monitor MCP Server v1.0.0 running via stdio");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
