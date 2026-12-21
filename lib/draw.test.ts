import assert from "node:assert/strict";
import { test } from "node:test";
import { draw } from "./draw";

const ids = ["a", "b", "c", "d", "e", "f"];

test("everyone gives and receives once, never to themselves or an excluded player", () => {
  for (let i = 0; i < 2000; i++) {
    const result = draw(ids, [["a", "b"], ["c", "d"]])!;
    assert.equal(result.size, ids.length);
    assert.equal(new Set(result.values()).size, ids.length);
    for (const [giver, receiver] of result) {
      assert.notEqual(giver, receiver);
      assert.ok(!["ab", "ba", "cd", "dc"].includes(giver + receiver));
    }
  }
});

test("reaches every valid outcome", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    seen.add(JSON.stringify([...draw(["a", "b", "c", "d"], [])!].sort()));
  }
  assert.equal(seen.size, 9);
});

test("finds the only solutions under tight exclusions", () => {
  for (let i = 0; i < 200; i++) assert.ok(draw(["a", "b", "c", "d"], [["a", "b"], ["c", "d"]]));
});

test("returns null when impossible", () => {
  assert.equal(draw(["a", "b", "c"], [["a", "b"]]), null);
  assert.equal(draw(["a"], []), null);
});
