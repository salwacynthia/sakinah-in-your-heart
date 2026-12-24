import assert from "node:assert/strict";
import { extractGuidance, FIELDS, GuidanceError, guidanceTool, TOOL_NAME } from "./guidance.ts";

const valid = Object.fromEntries(Object.keys(FIELDS).map((k) => [k, `value for ${k}`]));
const call = (input: unknown) => [{ type: "tool_use", name: TOOL_NAME, input }];

function codeOf(fn: () => unknown): string {
  try {
    fn();
  } catch (e) {
    assert.ok(e instanceof GuidanceError, "expected a GuidanceError");
    return e.code;
  }
  throw new assert.AssertionError({ message: "expected extractGuidance to throw" });
}

Deno.test("accepts a complete tool call", () => {
  assert.equal(extractGuidance(call(valid)).reflection, "value for reflection");
});

Deno.test("tool schema requires exactly the fields the validator checks", () => {
  assert.deepEqual([...guidanceTool.input_schema.required].sort(), Object.keys(FIELDS).sort());
});

Deno.test("rejects a missing field", () => {
  const { reflection: _omit, ...rest } = valid;
  assert.equal(codeOf(() => extractGuidance(call(rest))), "schema_mismatch");
});

Deno.test("rejects empty and whitespace-only fields", () => {
  assert.equal(codeOf(() => extractGuidance(call({ ...valid, ayat: "   " }))), "schema_mismatch");
});

Deno.test("rejects absurdly long fields", () => {
  assert.equal(
    codeOf(() => extractGuidance(call({ ...valid, reflection: "x".repeat(2001) }))),
    "schema_mismatch",
  );
});

Deno.test("strips unknown fields", () => {
  const out = extractGuidance(call({ ...valid, injected: "<script>" }));
  assert.ok(!("injected" in out));
});

Deno.test("fails when the model answered without calling the tool", () => {
  assert.equal(codeOf(() => extractGuidance([{ type: "text" }])), "no_tool_call");
});
