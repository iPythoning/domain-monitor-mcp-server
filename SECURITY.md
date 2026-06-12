# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |

## Reporting a Vulnerability

This MCP server makes no outbound network connections beyond:
- `rdap.org` — for WHOIS/RDAP domain expiry lookups
- `crt.sh` — for SSL/TLS certificate transparency queries

No API keys, credentials, or user data are collected, stored, or transmitted.

To report a security vulnerability, please open a GitHub Issue.
