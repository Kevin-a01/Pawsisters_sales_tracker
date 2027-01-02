// Testa riktiga route-funktioner med en fejkad databas, aldrig Railway.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const expenseData = require("../utils/expenseData");

const valid = {
  title: " Garn ",
  amount: "249,90",
  expense_date: "2026-12-31",
  maker: "T-M",
  notes: " Kvitto ",
};

function setup(rows = [{ id: 1 }], fails = false) {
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
    fs.readFileSync(path.join(__dirname, "../routes/expenses.js"), "utf8"),
    {
      require(name) {
        if (name === "express") return { Router: () => router };
        if (name === "../utils/expenseData") return expenseData;
        if (name === "../db")
          return {
            async query(sql, params = []) {
              queries.push({ sql, params: Array.from(params) });
              if (fails) throw new Error("database down");
              return { rows };
            },
          };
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

test("utgifter valideras i backend, inklusive verkliga kalenderdagar", async () => {
  const { queries, invoke } = setup();
  for (const bad of [
    { title: " " },
    { title: "x".repeat(161) },
    { amount: 0 },
    { amount: -1 },
    { amount: "1.001" },
    { amount: "1e2" },
    { amount: "100000000" },
    { expense_date: "2026-02-29" },
    { expense_date: "2026-02-30" },
    { expense_date: "2026-12-31T23:00:00Z" },
    { expense_date: "0000-01-01" },
    { maker: "X" },
    { notes: null },
    { notes: "x".repeat(1001) },
  ])
    assert.equal((await invoke("POST /", { ...valid, ...bad })).code, 400);
  assert.equal((await invoke("POST /", null)).code, 400);
  assert.equal(queries.length, 0);
  assert.equal((await invoke("POST /", valid)).code, 201);
  assert.match(queries[0].sql, /INSERT INTO expenses/);
  assert.match(queries[0].sql, /to_char\(expense_date/);
  assert.deepEqual(queries[0].params, [
    "Garn",
    249.9,
    "2026-12-31",
    "T-M",
    "Kvitto",
  ]);
  assert.equal(
    (
      await invoke("POST /", {
        ...valid,
        maker: null,
        expense_date: "2028-02-29",
      })
    ).code,
    201,
  );
  assert.equal(queries[1].params[3], null);
});

test("GET sorterar på utgiftsdatum och skickar datum utan tidszon", async () => {
  const { queries, invoke } = setup();
  assert.equal((await invoke("GET /")).code, 200);
  assert.match(queries[0].sql, /to_char\(expense_date, 'YYYY-MM-DD'\)/);
  assert.match(queries[0].sql, /ORDER BY expenses.expense_date DESC, id DESC/);
});

test("redigering och borttagning kräver rätt id och version", async () => {
  const { queries, invoke } = setup();
  for (const route of ["PUT /:id", "DELETE /:id"]) {
    assert.equal((await invoke(route, valid)).code, 400);
    assert.equal(
      (await invoke(route, { ...valid, version: 1 }, "abc")).code,
      400,
    );
  }
  assert.equal(queries.length, 0);
  assert.equal(
    (await invoke("PUT /:id", { ...valid, version: 3 }, "2")).code,
    200,
  );
  assert.match(queries[0].sql, /WHERE id = \$6 AND version = \$7/);
  assert.deepEqual(queries[0].params.slice(-2), [2, 3]);
  assert.equal((await invoke("DELETE /:id", { version: 3 }, "2")).code, 200);
  assert.match(
    queries[1].sql,
    /DELETE FROM expenses WHERE id = \$1 AND version = \$2/,
  );
  assert.deepEqual(queries[1].params, [2, 3]);
});

test("gamla versioner ger konflikt och databasfel rapporteras", async () => {
  const stale = setup([]);
  assert.equal(
    (await stale.invoke("PUT /:id", { ...valid, version: 1 })).code,
    409,
  );
  assert.equal((await stale.invoke("DELETE /:id", { version: 1 })).code, 409);
  const failure = setup([], true);
  assert.equal((await failure.invoke("GET /")).code, 500);
  assert.equal((await failure.invoke("POST /", valid)).code, 500);
});
