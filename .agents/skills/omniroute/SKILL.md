---
name: omniroute
description: >-
  AI gateway and multi-provider routing umbrella skill for diegosouzapw/OmniRoute.
  Use when configuring or routing requests across multiple LLM providers, setting up
  quota-aware fallback combos, RTK/Caveman token compression, OmniRoute MCP server
  (`omniroute --mcp`), or choosing among the 45 specialized `omni-*` API and `cli-*` CLI skills.
---

# OmniRoute — Unified AI Gateway & Multi-Provider Router

Operational guide and index for **OmniRoute** (`https://github.com/diegosouzapw/OmniRoute`, installed globally at `D:\npm-global\omniroute.cmd`).

## Quick CLI & Gateway Commands

```powershell
omniroute --version          # Verify installed CLI version
omniroute serve --headless   # Start local gateway on http://localhost:20128
omniroute health             # Check gateway health, circuit breakers, and quotas
omniroute --mcp              # Launch OmniRoute stdio MCP server (110+ tools)
```

## Entry-Point Specialized Skills

OmniRoute ships **45 dedicated skills** (installed alongside this skill):

- **REST API Entry Point**: Activate `omni-auth` first, then `omni-providers`, `omni-models`, `omni-combos-routing`, `omni-inference`, `omni-compression`, `omni-context-rtk`, `omni-budget`, `omni-resilience`, `omni-cache`, `omni-mcp`, `omni-agents-a2a`, etc.
- **CLI Entry Point**: Activate `cli-serve` first, then `cli-providers`, `cli-models`, `cli-routing`, `cli-chat`, `cli-compression`, `cli-resilience`, `cli-cost-usage`, `cli-mcp`, `cli-eval`, `config-codex-cli`, etc.

## Progressive References

- Full 45-skill directory & descriptions: [SKILLS-CATALOG.md](./references/SKILLS-CATALOG.md)
- Full MCP Server architecture, scopes & 110 tools: [MCP-SERVER.md](./references/MCP-SERVER.md)

## Security & Architecture Guardrails

1. **Server-Side Credentials Only**: Never expose upstream provider API keys, OAuth tokens, or OmniRoute management passwords to browser/mobile clients.
2. **Quota-Aware Combos**: Configure ordered fallback chains (`priority`, `weighted`, `auto-combo`) so `429` / `5xx` errors fail over cleanly without hardcoding single-provider SDKs.
3. **Bounded Compression**: Use RTK/Caveman compression only on non-authoritative context; never compress or alter security payloads, tokens, or structured schemas.
