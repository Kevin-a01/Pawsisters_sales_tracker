// Testa lager-API:ets riktiga handlers utan att ansluta till Railway.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function setup(rows = [{ id: 1, quantity: 3 }]) {
  const queries = [];
  const handlers = {};
  const router = {
    get() {},
    delete() {},
    post(route, ...fns) {
      handlers["POST " + route] = fns.at(-1);
    },
    put(route, ...fns) {
      handlers["PUT " + route] = fns.at(-1);
    },
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../routes/inventory.js"), "utf8"),
    {
      require(name) {
        if (name === "express") return { Router: () => router };
        if (name === "../middleware/upload") return { single: () => () => {} };
        if (name === "../db")
          return {
            async query(sql, params) {
              queries.push({ sql, params: Array.from(params) });
              return { rows };
            },
          };
        throw new Error(name);
      },
      module: { exports: {} },
      console: { error() {} },
    },
  );
  async function invoke(route, body, file) {
    const res = {
      code: 200,
      status(code) {
        this.code = code;
        return this;
      },
      json(value) {
        this.body = value;
        return this;
      },
    };
    await handlers[route]({ params: { id: "1" }, body, file }, res);
    return res;
  }
  return { queries, invoke };
}

test("snabbjustering använder ett atomärt UPDATE med gränser", async () => {
  const { queries, invoke } = setup();
  const response = await invoke("POST /:id/adjust-stock", { delta: -1 });
  assert.equal(response.code, 200);
  assert.match(
    queries[0].sql,
    /quantity::bigint \+ \$1::bigint BETWEEN 0 AND 2147483647/,
  );
  assert.deepEqual(queries[0].params, [-1, "1"]);
});

test("avvisar ogiltiga ändringar och returnerar konflikt när saldo saknas", async () => {
  const { queries, invoke } = setup([]);
  for (const delta of [0, "1", 1.5, 2147483648]) {
    assert.equal((await invoke("POST /:id/adjust-stock", { delta })).code, 400);
  }
  assert.equal(queries.length, 0);
  assert.equal(
    (await invoke("POST /:id/adjust-stock", { delta: -1 })).code,
    409,
  );
});

test("ändrar endast skickade fält, även när bilden ersätts", async () => {
  const { queries, invoke } = setup();
  assert.equal(
    (
      await invoke(
        "PUT /:id",
        { name: "Ny sticker", maker: "T+M", price: "30,50" },
        { path: "https://example.test/image.png" },
      )
    ).code,
    200,
  );
  assert.equal(
    queries[0].sql,
    "UPDATE inventory SET name = $1, maker = $2, price = $3, image = $4 WHERE id = $5 RETURNING *",
  );
  assert.deepEqual(queries[0].params, [
    "Ny sticker",
    "T+M",
    30.5,
    "https://example.test/image.png",
    "1",
  ]);
});

test("manuellt saldo kontrollerar tidigare värde och befintligt PUT fungerar", async () => {
  const { queries, invoke } = setup([]);
  assert.equal(
    (await invoke("PUT /:id", { quantity: 6, expectedQuantity: 3 })).code,
    409,
  );
  assert.match(queries[0].sql, /WHERE id = \$2 AND quantity = \$3/);
  assert.deepEqual(queries[0].params, [6, "1", 3]);
  const legacy = setup();
  assert.equal(
    (await legacy.invoke("PUT /:id", { quantity: 0, price: 0 })).code,
    200,
  );
});

test("ogiltiga fält avvisas innan databasfråga", async () => {
  const { queries, invoke } = setup();
  for (const body of [
    { maker: "X" },
    { name: "" },
    { price: -1 },
    { quantity: -1 },
    { quantity: 2, expectedQuantity: null },
    { unrelated: 5 },
  ]) {
    assert.equal((await invoke("PUT /:id", body)).code, 400);
  }
  assert.equal(queries.length, 0);
});
