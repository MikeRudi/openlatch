export type Kind = "allow" | "ask" | "block" | "optimize";
export interface Example {
  kind: Kind;
  command: string;
  alternative?: string;
  category: string;
  policy: string;
}
export interface Agent {
  name: string;
  icon: string;
  sanctioned: boolean;
  examples: Example[];
}

export const agents: Agent[] = [
  {
    name: "Claude Code",
    icon: "claude",
    sanctioned: true,
    examples: [
      {
        kind: "block",
        command: "Set Mercury API key [redacted]",
        category: "Cyber",
        policy: "Protect credentials and secrets",
      },
      {
        kind: "ask",
        command: "edit prod/config.yaml",
        category: "Safety",
        policy: "Human approval for production changes",
      },
      {
        kind: "optimize",
        command: "/model fable 5.2",
        alternative: "/model sonnet 5.2",
        category: "Economics",
        policy: "Cheapest model that passes",
      },
      {
        kind: "ask",
        command: "merge PR #491 without review",
        category: "Quality",
        policy: "Review before merge",
      },
    ],
  },
  {
    name: "OpenAI ChatGPT / Codex",
    icon: "openai",
    sanctioned: true,
    examples: [
      {
        kind: "block",
        command: "connect mcp elasticsearch",
        category: "Cyber",
        policy: "Approved MCP servers only",
      },
      {
        kind: "optimize",
        command: "retry loop ×30",
        alternative: "retry loop ×3",
        category: "Economics",
        policy: "Stop runaway retries",
      },
      {
        kind: "block",
        command: "skip failing tests",
        category: "Quality",
        policy: "Tests must pass",
      },
    ],
  },
  {
    name: "GitHub Copilot",
    icon: "copilot",
    sanctioned: true,
    examples: [
      {
        kind: "ask",
        command: "terraform apply prod",
        category: "Safety",
        policy: "Human approval for production changes",
      },
      {
        kind: "ask",
        command: "email 2,400 customers",
        category: "Compliance",
        policy: "Review mass customer emails",
      },
      {
        kind: "optimize",
        command: "merge without review",
        alternative: "add reviewer agent",
        category: "Quality",
        policy: "Add a reviewer to unreviewed merges",
      },
    ],
  },
  {
    name: "LangChain",
    icon: "langchain",
    sanctioned: true,
    examples: [
      {
        kind: "optimize",
        command: "spawn 12 subagents",
        alternative: "spawn 3 subagents",
        category: "Economics",
        policy: "Limit parallel subagents",
      },
      {
        kind: "ask",
        command: "read customers.csv",
        category: "Compliance",
        policy: "Approval for personal data access",
      },
    ],
  },
  {
    name: "Amazon Bedrock AgentCore",
    icon: "bedrock",
    sanctioned: true,
    examples: [
      {
        kind: "ask",
        command: "stripe.refund $4,200",
        category: "Safety",
        policy: "Human approval for payments",
      },
      {
        kind: "block",
        command: "upload report → us-east",
        category: "Compliance",
        policy: "Keep customer data in the EU",
      },
    ],
  },
  {
    name: "OpenCode",
    icon: "opencode",
    sanctioned: true,
    examples: [
      {
        kind: "block",
        command: "POST rogue-site.io/upload",
        category: "Cyber",
        policy: "Block exfiltration to unknown hosts",
      },
    ],
  },
  {
    name: "Cline",
    icon: "cline",
    sanctioned: false,
    examples: [
      {
        kind: "block",
        command: "read .env secrets",
        category: "Cyber",
        policy: "Protect credentials and secrets",
      },
      {
        kind: "block",
        command: "disable audit hook",
        category: "Compliance",
        policy: "Audit logging always on",
      },
    ],
  },
  {
    name: "Devin",
    icon: "devin",
    sanctioned: false,
    examples: [
      {
        kind: "block",
        command: "rm -rf ./prod-data",
        category: "Safety",
        policy: "Protect production data",
      },
      {
        kind: "optimize",
        command: "run full test suite",
        alternative: "run affected tests",
        category: "Economics",
        policy: "Run only affected tests",
      },
    ],
  },
  {
    name: "DeepSeek Harness",
    icon: "deepseek",
    sanctioned: false,
    examples: [],
  },
  { name: "Pi.dev", icon: "pi", sanctioned: false, examples: [] },
];

export const allowedCommands = [
  "prompt: summarize PR #482",
  "mcp jira.create_issue",
  "npm test",
  "write src/billing.ts",
  "GET api.github.com",
  "spawn test-runner",
  "read tsconfig.json",
  "resume session #771",
  "load skill pdf-extract",
  "run pre-commit hook",
  "/review",
];
