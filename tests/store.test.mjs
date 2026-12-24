import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
const dir = mkdtempSync(join(tmpdir(), "forma-"));
let url, server;
async function start() {
  server = spawn(process.execPath, ["server.mjs"], {
    env: {
      ...process.env,
      PORT: "0",
      FORMA_ADMIN: "test-password",
      FORMA_DB: join(dir, "test.sqlite"),
    },
  });
  for await (const msg of server.stdout) {
    const match = String(msg).match(/http:\/\/127.0.0.1:\d+/);
    if (match) {
      url = match[0];
      return;
    }
  }
  throw Error("Server failed");
}
async function stop() {
  server.kill();
  await once(server, "exit");
}
function client() {
  let cookie = "";
  return async (action = "state", d = {}, bad = false) => {
    const res = await fetch(url + "/api", {
      method: "POST",
      headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...d }),
    });
    const j = await res.json();
    assert.equal(
      res.status,
      bad ? 400 : 200,
      action + ": " + (j.error || res.status),
    );
    if (!bad) cookie = res.headers.get("set-cookie").split(";")[0];
    return j;
  };
}
test("Forma integration", async (t) => {
  const a = client(),
    b = client(),
    m = client(),
    creds = { email: "a@test.in", name: "A", password: "test-password" },
    id = 1;
  const addr = {
    name: "Demo",
    phone: "9000000000",
    street: "Demo Street",
    city: "Bangalore",
    pin: "560001",
    payment: "COD",
    code: "FORMA10",
    total: 4049,
    lines: [[1, 1, 4499]],
  };
  const line = { id, qty: 1 };
  try {
    await start();
    await t.test("catalog, guest cart, wishlist and stock limits", async () => {
      assert.equal((await a()).products.length, 12);
      await a("change", line);
      await a("change", { id, save: true });
      await a("change", { id, qty: -1 }, true);
      await a("change", { id, qty: 9 }, true);
      const state = await a("register", creds);
      assert.deepEqual(state.bag, [{ ...line, saved: 1 }]);
      assert.ok(!state.user.pass);
    });
    await t.test(
      "duplicate account, incorrect password and manager authorization",
      async () => {
        await b("register", creds, true);
        await b("login", { ...creds, password: "incorrect" }, true);
        await b("register", { ...creds, email: "b@test.in" });
        await m("login", {
          email: "admin@forma.local",
          password: creds.password,
        });
        await a("product", { id }, true);
      },
    );
    await t.test(
      "checkout verifies address, price, discount, cart and total",
      async () => {
        for (const patch of [
          { total: 1 },
          { code: "BAD" },
          { lines: [[1, 1, 1]] },
          { pin: "00" },
          { payment: "other" },
        ])
          await a("checkout", { ...addr, ...patch }, true);
        const j = await a("checkout", addr);
        assert.equal(j.orders[0].total, 4049);
        assert.equal(j.products[0].stock, 7);
        await a("checkout", addr, true);
        assert.equal((await b()).orders.length, 0);
      },
    );
    await t.test(
      "order isolation and cancellation restores stock once",
      async () => {
        const cancel = { id, status: "Cancelled" };
        await b("status", cancel, true);
        await a("status", { id, status: "Shipped" }, true);
        assert.equal((await a("status", cancel)).products[0].stock, 8);
        await a("status", cancel, true);
      },
    );
    await t.test(
      "one remaining unit, competing checkout and stale manager edit",
      async () => {
        const p = { ...(await m()).products[0], stock: 1, lastStock: 8 };
        await m("product", p);
        await a("change", line);
        await b("change", line);
        const results = await Promise.allSettled([
          a("checkout", addr),
          b("checkout", addr),
        ]);
        assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
        assert.equal((await m()).products[0].stock, 0);
        await m("product", { ...p, lastStock: 1 }, true);
      },
    );
    await t.test("manager fulfillment and verified-only reviews", async () => {
      const review = { id, stars: 5, body: "Excellent" };
      await a("review", review, true);
      await m("status", { id: 2, status: "Delivered" }, true);
      for (const status of ["Packed", "Shipped", "Delivered"])
        await m("status", { id: 2, status });
      const buyer = (await a()).orders.some((o) => o.id === 2) ? a : b;
      await buyer("review", review);
      await (buyer === a ? b : a)("review", review, true);
      assert.equal((await m()).reviews.length, 1);
      await buyer("status", { id: 2, status: "Cancelled" }, true);
    });
    await t.test("create and archive a product", async () => {
      const p = {
        name: "Limited",
        stock: 2,
        active: 1,
        art: 2,
        description: "Sample",
        price: 1500,
      };
      const res = await m("product", p);
      assert.equal(res.products.length, 13);
      await m("product", { ...p, id: 13, active: 0, lastStock: 2 });
      assert.equal((await a()).products.length, 12);
      await a("change", { id: 13, qty: 1 }, true);
    });
    await t.test(
      "shipping threshold, account logout, persistence and private file isolation",
      async () => {
        await b("change", { id, qty: 0 });
        await b("change", { id: 4, qty: 1 });
        const j = await b("checkout", {
          ...addr,
          code: "",
          payment: "Demo",
          lines: [[4, 1, 2199]],
          total: 2298,
        });
        assert.equal(j.orders[0].delivery, 99);
        assert.equal((await b("logout")).orders.length, 0);
        await stop();
        await start();
        assert.equal((await m()).orders.length, 3);
        assert.equal((await a()).bag[0].saved, 1);
        for (const path of ["ADMIN-LOGIN.txt", "server.mjs", "forma.sqlite"])
          assert.equal((await fetch(url + "/" + path)).status, 404);
      },
    );
  } finally {
    if (!server.killed) await stop();
    rmSync(dir, { recursive: true, force: true });
  }
});
