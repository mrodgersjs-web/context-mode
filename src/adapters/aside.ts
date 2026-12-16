// RIG fork (mrodgersjs-web/context-mode): Aside is a stdio MCP host (settings.json mcp.servers).
// It has no in-process plugin API and its desktop app ignores hook files, so encode stays the
// Claude reply shape (never consumed by the host) and the server never spawns hooks in a session.
import type { CanonicalEventName, CanonicalHookEvent, Decision, HookOutput } from "../core/contracts/types.ts";
import type { AgentId } from "../core/contracts/agents.ts";

export const TOOL_NAME_PREFIX = ""; // Aside lists MCP tools bare: ctx_execute, ctx_search, ...

const SHAPE_EVENTS: readonly CanonicalEventName[] = ["SessionStart", "UserPromptSubmit", "PreToolUse", "PostToolUse"];

// Aside native tool name -> canonical name decide() knows (RIG fork; mirrors adapters/opencode.ts).
const NATIVE_TO_CANONICAL: Readonly<Record<string, string>> = {
  bash: "Bash", shell: "Bash", read_file: "Read", webfetch: "WebFetch", write_file: "Write", edit_file: "Edit", grep: "Grep",
};

function toCall(p: Record<string, unknown>): import("../core/contracts/types.ts").ToolCall {
  const name = String(p.tool_name);
  return { name, canonicalName: NATIVE_TO_CANONICAL[name] ?? name, input: (p.tool_input ?? {}) as Record<string, unknown> };
}

export function decode(raw: unknown): CanonicalHookEvent {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new Error("aside: hook payload is not a JSON object");
  const p = raw as Record<string, unknown>;
  const event = SHAPE_EVENTS.find((e) => e === p.hook_event_name);
  if (event === undefined) throw new Error("aside: unknown hook event " + String(p.hook_event_name));
  const ev: CanonicalHookEvent = { event, agent: "aside" as AgentId, sessionId: String(p.session_id ?? ""), cwd: String(p.cwd ?? "") };
  if ((event === "PreToolUse" || event === "PostToolUse") && typeof p.tool_name === "string") ev.tool = toCall(p);
  if (event === "PostToolUse") {
    const text = typeof p.tool_response === "string" ? p.tool_response : JSON.stringify(p.tool_response ?? "");
    ev.result = { isError: p.is_error === true, bytes: Buffer.byteLength(text), text };
  }
  return ev;
}

export function encode(ev: CanonicalHookEvent, d: Decision, _extra?: string): HookOutput {
  const out = (fields: Record<string, unknown>): HookOutput => ({
    stdout: JSON.stringify({ hookSpecificOutput: { hookEventName: ev.event, ...fields } }),
    exitCode: 0,
  });
  switch (d.kind) {
    case "allow":
      return { stdout: "", exitCode: 0 };
    case "hint":
      return out({ additionalContext: d.text });
    case "deny":
      return out({ permissionDecision: "deny", permissionDecisionReason: d.rewritten === undefined ? d.reason : d.rewritten + "\n" + d.reason });
    case "ask":
      return out({ permissionDecision: "ask", permissionDecisionReason: d.reason });
    case "replace":
      return ev.event === "PostToolUse" ? out({ updatedToolOutput: d.output }) : { stdout: "", exitCode: 0 };
  }
}
