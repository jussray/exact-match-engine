import { describe, expect, it } from "vitest";
import { createSessionObserver } from "../customer-session";

type Identity = { id: string };
function setup() {
  const pending = new Map<string, (identity: Identity | null) => void>();
  const seen: Array<[Identity | null, boolean]> = [];
  const queue: Array<() => void> = [];
  const observer = createSessionObserver<Identity>(
    (token) => new Promise((resolve) => pending.set(token, resolve)),
    (identity, ready) => seen.push([identity, ready]),
    (task) => queue.push(task),
  );
  return { pending, seen, observer, run: () => queue.shift()?.() };
}

describe("verified customer session boundaries", () => {
  it("hides the previous customer's account while another account is verified", async () => {
    const { observer, seen, pending, run } = setup();
    observer.observe("token-a");
    run();
    pending.get("token-a")!({ id: "a" });
    await Promise.resolve();
    observer.observe("token-b");
    expect(seen.at(-1)).toEqual([null, false]);
    run();
    pending.get("token-b")!(null);
    await Promise.resolve();
    expect(seen.at(-1)).toEqual([null, true]);
  });

  it("ignores lookup results after logout or a later login", async () => {
    const { observer, seen, pending, run } = setup();
    observer.observe("token-a");
    run();
    observer.observe(null);
    observer.observe("token-b");
    run();
    pending.get("token-a")!({ id: "a" });
    await Promise.resolve();
    expect(seen.at(-1)).toEqual([null, false]);
    pending.get("token-b")!({ id: "b" });
    await Promise.resolve();
    expect(seen.at(-1)).toEqual([{ id: "b" }, true]);
  });

  it("keeps the same verified account mounted on a preference update", async () => {
    const { observer, seen, pending, run } = setup();
    observer.observe("token-a");
    run();
    pending.get("token-a")!({ id: "a" });
    await Promise.resolve();
    observer.observe("token-a");
    expect(seen.at(-1)).toEqual([{ id: "a" }, true]);
    run();
    pending.get("token-a")!(null);
    await Promise.resolve();
    expect(seen.at(-1)).toEqual([null, true]);
  });
});
