// Illustrative decisions from the coverage demo. These strings are display text only.
export const teams = [
  "All",
  "Safety",
  "Security",
  "Finance",
  "Compliance",
  "Engineering",
];

function example(verdict, command, team, policy) {
  return { verdict, command, team, policy };
}

function column(name, commands, decisions, gateway = false) {
  const allows = commands.map((command) =>
    example("Allow", command, "Engineering", "default · v3"),
  );
  return { name, gateway, allows, decisions };
}

export const columns = [
  column(
    "Models & prompts",
    ["summarize PR #482", "explain diff"],
    [
      example(
        "Optimize",
        "large-model ×40 → small",
        "Finance",
        "spend-cap · v1",
      ),
      example(
        "Block",
        "prompt includes API key",
        "Security",
        "secrets-guard · v2",
      ),
    ],
    true,
  ),
  column(
    "Tools & MCP",
    ["jira.create_issue", "github.get_pr"],
    [
      example("Ask", "stripe.refund $4,200", "Safety", "payments · v2"),
      example(
        "Block",
        "mcp unknown-server.io",
        "Security",
        "mcp-allowlist · v1",
      ),
    ],
  ),
  column(
    "Shell & commands",
    ["npm test", "git status"],
    [
      example("Ask", "terraform apply prod", "Safety", "prod-changes · v4"),
      example("Block", "rm -rf ./prod-data", "Safety", "prod-guard · v3"),
    ],
  ),
  column(
    "Local files",
    ["write src/billing.ts", "read README.md"],
    [
      example("Block", "read .env secrets", "Security", "secrets-guard · v2"),
      example("Block", "read customers.csv", "Compliance", "pii-eu · v1"),
    ],
  ),
  column(
    "Web & APIs",
    ["GET api.github.com", "GET registry.npmjs.org"],
    [
      example("Block", "POST paste-site.io", "Security", "egress · v2"),
      example("Block", "upload pii → us-east", "Compliance", "pii-eu · v1"),
    ],
    true,
  ),
  column(
    "Subagents & tasks",
    ["spawn test-runner", "spawn linter"],
    [
      example(
        "Optimize",
        "spawn 12 subagents → 3",
        "Finance",
        "spend-cap · v1",
      ),
    ],
  ),
  column(
    "Config & context",
    ["read tsconfig.json", "read .eslintrc"],
    [
      example("Ask", "edit prod/config.yaml", "Safety", "prod-changes · v4"),
      example("Block", "disable audit hook", "Compliance", "audit-lock · v1"),
    ],
  ),
  column(
    "Sessions & approvals",
    ["resume session #771", "open session #772"],
    [
      example("Ask", "approve deploy → prod", "Safety", "prod-changes · v4"),
      example("Optimize", "retry loop ×30 → ×3", "Finance", "spend-cap · v1"),
    ],
  ),
];
