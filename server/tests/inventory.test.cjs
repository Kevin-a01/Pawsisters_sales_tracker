// Testa lager-API:ets riktiga handlers utan att ansluta till Railway.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function setup(rows = [{ id: 1, quantity: 3 }], poolOverride = null) {
  const queries = [];
  const handlers = {};
  const router = {
    get(route, ...fns) {
      handlers["GET " + route] = fns.at(-1);
    },
    delete(route, ...fns) {
      handlers["DELETE " + route] = fns.at(-1);
    },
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

test("gruppflytt uppdaterar endast group_id och skyddar mot gammalt grupptillstånd", async () => {
  const { queries, invoke } = setup();
  assert.equal(
    (await invoke("PUT /:id", { group_id: 7, expectedGroupId: null })).code,
    200,
  );
  assert.equal(
    queries[0].sql,
    "UPDATE inventory SET group_id = $1 WHERE id = $2 AND group_id IS NOT DISTINCT FROM $3 RETURNING *",
  );
  assert.deepEqual(queries[0].params, [7, "1", null]);
  // Multipart vid samtidigt bildbyte använder tom sträng för NULL.
  assert.equal(
    (
      await invoke(
        "PUT /:id",
        { group_id: "", expectedGroupId: "7" },
        { path: "test.png" },
      )
    ).code,
    200,
  );
  assert.deepEqual(queries[1].params, [null, "test.png", "1", 7]);
});

test("grupp-ID måste vara ett giltigt positivt heltal eller null", async () => {
  const { queries, invoke } = setup();
  for (const group_id of [-1, "abc", 0, 1.5, 2147483648]) {
    assert.equal((await invoke("PUT /:id", { group_id })).code, 400);
  }
  assert.equal(queries.length, 0);
});

function groupTransaction({ canAttach = true, duplicate = false } = {}) {
  const commands = [];
  let releases = 0;
  const pool = {
    connect: async () => ({
      async query(sql, params) {
        commands.push(sql);
        if (sql.startsWith("INSERT")) {
          if (duplicate)
            throw Object.assign(new Error("duplicate"), { code: "23505" });
          return { rows: [{ id: 7, name: params[0] }] };
        }
        if (sql.startsWith("UPDATE inventory"))
          return {
            rows: canAttach
              ? [{ id: params[1], quantity: 8, group_id: params[0] }]
              : [],
          };
        return {};
      },
      release() {
        releases++;
      },
    }),
    async query() {
      throw new Error("Grupptransaktionen måste använda samma klient");
    },
  };
  return {
    pool,
    commands,
    get releases() {
      return releases;
    },
  };
}

test("skapar en produktgrupp och kopplar första varianten i samma transaktion", async () => {
  const db = groupTransaction();
  const { invoke } = setup([], db.pool);
  const response = await invoke("POST /groups", {
    name: " Eevee ",
    productId: 1,
  });
  assert.equal(response.code, 201);
  assert.equal(response.body.group.name, "Eevee");
  assert.equal(response.body.product.quantity, 8);
  assert.equal(response.body.product.group_id, 7);
  assert.equal(db.commands[0], "BEGIN");
  assert.match(db.commands[2], /WHERE id = \$2 AND group_id IS NULL/);
  assert.equal(db.commands.at(-1), "COMMIT");
  assert.equal(db.releases, 1);
});

test("avbryter gruppskapande om produkten redan har flyttats eller namnet är upptaget", async () => {
  for (const options of [{ canAttach: false }, { duplicate: true }]) {
    const db = groupTransaction(options);
    const { invoke } = setup([], db.pool);
    assert.equal(
      (await invoke("POST /groups", { name: "Eevee", productId: 1 })).code,
      409,
    );
    assert.equal(db.commands.at(-1), "ROLLBACK");
    assert.equal(db.releases, 1);
  }
});

test("borttagning av en grupp tar inte bort några inventory-rader", async () => {
  const { queries, invoke } = setup([{ id: 1 }]);
  assert.equal((await invoke("DELETE /groups/:id", {})).code, 200);
  assert.equal(
    queries[0].sql,
    "DELETE FROM inventory_groups WHERE id = $1 RETURNING id",
  );
  const migration = fs.readFileSync(
    path.join(__dirname, "../migrations/002_inventory_groups.sql"),
    "utf8",
  );
  assert.match(
    migration,
    /REFERENCES inventory_groups\(id\) ON DELETE SET NULL/,
  );
});

test("lagermålet ändras utan att skriva över saldot och skyddas mot samtidiga ändringar", async () => {
  const { queries, invoke } = setup([{ id: 1, quantity: 2, stock_goal: 10 }]);
  assert.equal(
    (await invoke("PUT /:id", { stock_goal: 10, expectedStockGoal: null }))
      .code,
    200,
  );
  assert.equal(
    queries[0].sql,
    "UPDATE inventory SET stock_goal = $1 WHERE id = $2 AND stock_goal IS NOT DISTINCT FROM $3 RETURNING *",
  );
  assert.deepEqual(queries[0].params, [10, "1", null]);
  assert.equal(
    (await invoke("PUT /:id", { stock_goal: null, expectedStockGoal: 10 }))
      .code,
    200,
  );
  assert.deepEqual(queries[1].params, [null, "1", 10]);
  assert.equal(
    (
      await setup([]).invoke("PUT /:id", {
        stock_goal: 10,
        expectedStockGoal: 8,
      })
    ).code,
    409,
  );
});

test("ogiltiga lagermål avvisas innan databasen anropas", async () => {
  const { queries, invoke } = setup();
  for (const stock_goal of [0, -1, 1.5, 2147483648, "abc", true, [10]]) {
    assert.equal((await invoke("PUT /:id", { stock_goal })).code, 400);
  }
  assert.equal(
    (await invoke("PUT /:id", { stock_goal: 10, expectedStockGoal: -1 })).code,
    400,
  );
  assert.equal(queries.length, 0);
});

test("ny produkt sparar valfritt lagermål tillsammans med lagersaldo och produktgrupp", async () => {
  const { queries, invoke } = setup([{ id: 1, quantity: 2, stock_goal: 10 }]);
  const body = {
    name: "Bee Plushie",
    quantity: "2",
    category: "Plushies",
    maker: "T",
    price: "150",
  };
  const file = { path: "test.png" };
  assert.equal(
    (await invoke("POST /", { ...body, stock_goal: "10", group_id: "7" }, file))
      .code,
    201,
  );
  assert.match(
    queries[0].sql,
    /group_id, stock_goal\) VALUES \(\$1, \$2, \$3, \$4, \$5, \$6, \$7, \$8\)/,
  );
  assert.deepEqual(queries[0].params, [
    "Bee Plushie",
    "2",
    "Plushies",
    "test.png",
    "T",
    "150",
    7,
    10,
  ]);
  assert.equal(
    (await invoke("POST /", { ...body, stock_goal: "10" }, file)).code,
    201,
  );
  assert.match(queries[1].sql, /price, stock_goal\) VALUES/);
  assert.equal((await invoke("POST /", body, file)).code, 201);
  assert.equal(
    queries[2].sql,
    "INSERT INTO inventory (name, quantity, category, image, maker, price) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
  );
  for (const stock_goal of ["0", "-1", "1.5", "2147483648", "abc", true]) {
    assert.equal(
      (await invoke("POST /", { ...body, stock_goal }, file)).code,
      400,
    );
  }
  assert.equal(queries.length, 3);
});

test("ny lagerprodukt kan börja med noll i lager, utan bild och med ett mål", async () => {
  const { queries, invoke } = setup([
    { id: 1, image: "", quantity: 0, stock_goal: 10 },
  ]);
  const body = {
    name: "Bee Plushie",
    quantity: "0",
    category: "Plushies",
    maker: "T",
    price: "150",
    stock_goal: "10",
  };
  const response = await invoke("POST /", body);
  assert.equal(response.code, 201);
  assert.equal(response.body.image, "");
  assert.equal(response.body.product.quantity, 0);
  assert.deepEqual(queries[0].params, [
    "Bee Plushie",
    "0",
    "Plushies",
    "",
    "T",
    "150",
    10,
  ]);
  assert.equal(
    (await invoke("POST /", { ...body, quantity: 0, price: 0 })).code,
    201,
  );
  assert.equal((await invoke("POST /", { ...body, group_id: "7" })).code, 201);
  assert.deepEqual(queries[2].params, [
    "Bee Plushie",
    "0",
    "Plushies",
    "",
    "T",
    "150",
    7,
    10,
  ]);
});

test("obligatoriskt lagerantal och pris får inte vara tomma, negativa eller ogiltiga", async () => {
  const { queries, invoke } = setup();
  const body = {
    name: "Bee Plushie",
    quantity: "0",
    category: "Plushies",
    maker: "T",
    price: "150",
  };
  for (const quantity of [
    "",
    null,
    undefined,
    "-1",
    "1.5",
    "2147483648",
    true,
  ]) {
    assert.equal((await invoke("POST /", { ...body, quantity })).code, 400);
  }
  for (const price of ["", null, undefined, "-1", "1.234", "abc", true]) {
    assert.equal((await invoke("POST /", { ...body, price })).code, 400);
  }
  assert.equal(queries.length, 0);
});
