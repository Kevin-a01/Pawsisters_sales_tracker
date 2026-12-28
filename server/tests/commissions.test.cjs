// Testa de riktiga route-funktionerna utan att ansluta till produktionsdatabasen.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function setup(rows = [{ id: 1 }], poolOverride) {
  const handlers = {};
  const queries = [];
  const router = Object.fromEntries(
    ["get", "post", "put", "delete"].map((method) => [
      method,
      (route, handler) => {
        handlers[method.toUpperCase() + " " + route] = handler;
      },
    ]),
  );
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../routes/commissions.js"), "utf8"),
    {
      require(name) {
        if (name === "express") return { Router: () => router };
        if (name === "../db")
          return (
            poolOverride || {
              async query(sql, params = []) {
                queries.push({ sql, params: Array.from(params) });
                return { rows };
              },
            }
          );
        throw new Error(name);
      },
      module: { exports: {} },
      console: { error() {} },
    },
  );
  async function invoke(route, body, id = "1") {
    const res = {
      code: 200,
      status(code) {
        this.code = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };
    await handlers[route]({ params: { id }, body }, res);
    return res;
  }
  return { queries, invoke };
}
module.exports = { setup };
const valid = {
  title: " Katt ",
  description: " rosa ",
  price: "55,50",
  maker: "T-M",
};
test("skapa commission validerar och använder parametrar", async () => {
  const { queries, invoke } = setup();
  for (const bad of [
    { title: " " },
    { price: -1 },
    { price: "1.001" },
    { price: Infinity },
    { maker: "T+M" },
    { description: null },
    { title: "x".repeat(161) },
  ]) {
    assert.equal((await invoke("POST /", { ...valid, ...bad })).code, 400);
  }
  assert.equal(queries.length, 0);
  assert.equal((await invoke("POST /", valid)).code, 201);
  assert.match(queries[0].sql, /INSERT INTO commissions/);
  assert.deepEqual(queries[0].params, ["Katt", "rosa", 55.5, "T-M"]);
});
test("version och ID krävs för ändringar", async () => {
  const { queries, invoke } = setup();
  for (const route of [
    "PUT /:id",
    "POST /:id/archive",
    "POST /:id/restore",
    "DELETE /:id",
  ]) {
    assert.equal((await invoke(route, valid)).code, 400);
    assert.equal(
      (await invoke(route, { ...valid, version: 1 }, "abc")).code,
      400,
    );
  }
  assert.equal(queries.length, 0);
});
test("uppdatera, lagra, återställ och ta bort begränsas till rätt rad och status", async () => {
  const { queries, invoke } = setup();
  assert.equal((await invoke("PUT /:id", { ...valid, version: 3 })).code, 200);
  assert.match(
    queries[0].sql,
    /WHERE id = \$5 AND version = \$6 AND archived_at IS NULL/,
  );
  assert.deepEqual(queries[0].params, ["Katt", "rosa", 55.5, "T-M", 1, 3]);
  assert.equal((await invoke("POST /:id/archive", { version: 4 })).code, 200);
  assert.match(
    queries[1].sql,
    /SET archived_at = CURRENT_TIMESTAMP, version = version \+ 1/,
  );
  assert.match(
    queries[1].sql,
    /WHERE id = \$1 AND version = \$2 AND archived_at IS NULL/,
  );
  assert.equal((await invoke("POST /:id/restore", { version: 5 })).code, 200);
  assert.match(queries[2].sql, /SET archived_at = NULL/);
  assert.match(queries[2].sql, /archived_at IS NOT NULL/);
  assert.equal((await invoke("DELETE /:id", { version: 6 })).code, 200);
  assert.match(
    queries[3].sql,
    /DELETE FROM commissions WHERE id = \$1 AND version = \$2 AND archived_at IS NULL/,
  );
});
test("samtidiga ändringar och fel status ger 409", async () => {
  const { invoke } = setup([]);
  for (const route of [
    "PUT /:id",
    "POST /:id/archive",
    "POST /:id/restore",
    "DELETE /:id",
  ]) {
    const res = await invoke(route, { ...valid, version: 1 });
    assert.equal(res.code, 409);
    assert.equal(res.body.code, "COMMISSION_CHANGED");
  }
});
