// Simulerad databas för att testa arkivering och återställning utan Railway.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Load the real handlers with an isolated fake pool. No Railway credentials,
// database connections or extra dependencies are needed for these tests.
function loadRoute(file, route, pool) {
  const handlers = new Map();
  const router = {
    post: (name, handler) => handlers.set(name, handler),
    get() {},
    delete() {},
  };
  const requireStub = (name) => {
    if (name === 'express') return { Router: () => router };
    if (name === '../db') return pool;
    throw new Error('Unexpected require: ' + name);
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, '../routes', file), 'utf8'),
    { require: requireStub, module: { exports: {} }, console: { log() {}, error() {} } }
  );
  return handlers.get(route);
}

const makeSale = (id, conid = 7) => ({
  id, conid, product: 'Sticker', price: '25.00', payment: 'Swish', maker: 'T-M',
});

function fakeDatabase({ sales = [makeSale(1), makeSale(2)], conventions = [7], failOn = '' } = {}) {
  let state = {
    sales: structuredClone(sales),
    conventions: conventions.map((id) => ({ id, title: 'Artist Alley', is_completed: false })),
    history: [],
    stock: 5,
    nextId: Math.max(0, ...sales.map((s) => s.id)) + 1,
  };
  // Två lagerrader med samma namn testar att bildvalet endast ändrar valt ID.
  state.inventory = [
    { id: 11, name: 'Sticker', quantity: 2 },
    { id: 12, name: 'Sticker', quantity: 1 },
    { id: 13, name: 'Sold out', quantity: 0 },
  ];
  let before;
  let released = 0;
  let discarded = false;
  const queries = [];
  let archiveInserts = 0;

  const client = {
    async query(sql, params = []) {
      const q = sql.replace(/\s+/g, ' ').trim();
      queries.push({ q, params });
      if (q === 'BEGIN') { before = structuredClone(state); return {}; }
      if (q === 'COMMIT') { before = undefined; return {}; }
      if (q === 'ROLLBACK') {
        if (before) state = before;
        before = undefined;
        return {};
      }
      if (failOn === 'inventory' && q.startsWith('UPDATE inventory')) throw new Error('Stock update failed');
      if (failOn === 'cleanup' && q.startsWith('DELETE FROM cons')) throw new Error('Cleanup failed');
      if (q.startsWith('SELECT id, title FROM cons') || q.startsWith('SELECT id FROM cons')) {
        return { rows: state.conventions.filter((c) => c.id === Number(params[0]) && !c.is_completed) };
      }
      if (q.startsWith('SELECT title FROM stored_products')) {
        return { rows: state.history.filter((s) => s.conId === Number(params[0])) };
      }
      if (q.startsWith('SELECT id, product, price, payment, maker FROM products')) {
        return { rows: state.sales.filter((s) => params[0].includes(s.id)) };
      }
      if (q.startsWith('INSERT INTO stored_products')) {
        if (++archiveInserts === 2 && failOn === 'secondArchive') throw new Error('Second insert failed');
        const [productId, conId, title, date, product, price, payment, maker, end_date] = params;
        state.history.push({ productId, conId, title, date, product, price, payment, maker, end_date });
        return { rowCount: 1 };
      }
      if (q.startsWith('UPDATE stored_products')) {
        for (const row of state.history) {
          if (row.conId === params[1]) row.end_date = params[0];
        }
        return {};
      }
      if (q.startsWith('DELETE FROM products WHERE id = ANY')) {
        const previous = state.sales.length;
        state.sales = state.sales.filter((s) => !params[0].includes(s.id));
        return { rowCount: previous - state.sales.length };
      }
      if (q.startsWith('DELETE FROM cons') && q.includes('NOT EXISTS')) {
        const previous = state.conventions.length;
        if (!state.sales.some((s) => s.conid === Number(params[0]))) {
          state.conventions = state.conventions.filter((c) => c.id !== Number(params[0]));
        }
        return { rowCount: previous - state.conventions.length };
      }
      if (failOn === 'saleInsert' && q.startsWith('INSERT INTO products')) throw new Error('Sale insert failed');
      if (q.startsWith('INSERT INTO products')) {
        const [product, price, payment, conid, maker] = params;
        const id = state.nextId++;
        state.sales.push({ id, product, price, payment, conid, maker });
        return { rows: [{ id }] };
      }
      if (q.startsWith('UPDATE inventory') && q.includes('WHERE id = $1')) {
        const [id, name] = params;
        const item = state.inventory.find(p => p.id === id && p.quantity > 0 && p.name.trim().toLowerCase() === name.trim().toLowerCase());
        if (!item) return { rows: [] };
        item.quantity--;
        const group = state.inventoryGroups?.find(g => g.id === item.group_id);
        return { rows: [{ name: item.name, quantity: item.quantity, group_name: group?.name ?? null }] };
      }
      if (q.startsWith('UPDATE inventory')) { state.stock--; return {}; }
      throw new Error('Unexpected query: ' + q);
    },
    release(discard) { released++; discarded = Boolean(discard); },
  };

  return {
    pool: {
      async connect() { return client; },
      async query() { throw new Error('Transaction must use the same client'); },
    },
    get state() { return state; },
    get released() { return released; },
    get discarded() { return discarded; },
    queries,
  };
}

async function invoke(handler, body) {
  const res = {
    code: 200,
    status(code) { this.code = code; return this; },
    json(value) { this.body = value; return this; },
  };
  await handler({ body }, res);
  return res;
}

const archiveBody = (ids, conId = 7) => ({
  conId, conDate: '2026-12-26', conTitle: 'Artist Alley',
  // Deliberately stale browser amounts: archive must use database values.
  products: ids.map((productId) => ({ productId, price: 999, payment: 'Kontant' })),
});
const archive = (db, ids, conId) =>
  invoke(loadRoute('stored_products.js', '/store', db.pool), archiveBody(ids, conId));

test('archives all selected sales, closes empty convention, commits and releases', async () => {
  const db = fakeDatabase();
  assert.equal((await archive(db, [1, 2])).code, 201);
  assert.equal(db.state.sales.length, 0);
  assert.equal(db.state.history.length, 2);
  assert.equal(db.state.history[0].price, '25.00');
  assert.equal(db.state.history[0].payment, 'Swish');
  assert.equal(db.state.conventions.length, 0);
  assert.equal(db.queries[0].q, 'BEGIN');
  assert.match(db.queries[1].q, /FOR UPDATE$/);
  assert.match(db.queries.find(({ q }) => q.startsWith('SELECT id, product')).q, /FOR UPDATE$/);
  assert.equal(db.queries.at(-1).q, 'COMMIT');
  assert.equal(db.released, 1);
});

test('rolls back if a new unarchived sale belongs to the convention being closed', async () => {
  const db = fakeDatabase({ sales: [makeSale(1), makeSale(2), makeSale(3, 8)], conventions: [7, 8] });
  assert.equal((await archive(db, [1])).code, 409);
  assert.deepEqual(db.state.sales.map((s) => s.id), [1, 2, 3]);
  assert.deepEqual(db.state.conventions.map((c) => c.id), [7, 8]);
  assert.equal(db.state.history.length, 0);
  assert.equal(db.queries.at(-1).q, 'ROLLBACK');
});

test('never deletes sales belonging to another convention', async () => {
  const db = fakeDatabase({ sales: [makeSale(1), makeSale(2, 8)], conventions: [7, 8] });
  assert.equal((await archive(db, [1])).code, 201);
  assert.deepEqual(db.state.sales.map((s) => s.id), [2]);
  assert.deepEqual(db.state.conventions.map((c) => c.id), [8]);
  assert.equal(db.state.history.length, 1);
});

test('rolls back partial archive if the second insert fails', async () => {
  const db = fakeDatabase({ failOn: 'secondArchive' });
  assert.equal((await archive(db, [1, 2])).code, 500);
  assert.equal(db.state.history.length, 0);
  assert.equal(db.state.sales.length, 2);
  assert.equal(db.state.conventions.length, 1);
  assert.equal(db.queries.at(-1).q, 'ROLLBACK');
  assert.equal(db.released, 1);
});

test('rolls back archive and deletion if convention cleanup fails', async () => {
  const db = fakeDatabase({ failOn: 'cleanup' });
  assert.equal((await archive(db, [1, 2])).code, 500);
  assert.equal(db.state.history.length, 0);
  assert.equal(db.state.sales.length, 2);
  assert.equal(db.state.conventions.length, 1);
  assert.equal(db.queries.at(-1).q, 'ROLLBACK');
});

test('rejects a stale or repeated request without creating duplicates', async () => {
  const db = fakeDatabase();
  assert.equal((await archive(db, [1, 9])).code, 409);
  assert.equal(db.state.history.length, 0);
  assert.equal(db.state.sales.length, 2);
  assert.equal((await archive(db, [1, 2])).code, 201);
  assert.equal((await archive(db, [1, 2])).code, 409);
  assert.equal(db.state.history.length, 2);
});

test('rejects duplicate IDs without connecting', async () => {
  const db = fakeDatabase();
  assert.equal((await archive(db, [1, 1])).code, 400);
  assert.equal(db.queries.length, 0);
});

test('next day: register without an active convention and append to the previous archive', async () => {
  const db = fakeDatabase();
  assert.equal((await archive(db, [1, 2])).code, 201);
  assert.equal(db.state.conventions.length, 0);
  const added = await sell(db, { ...saleBody, conId: null });
  assert.equal(added.code, 201);
  assert.equal((await archive(db, [added.body.productId], 7)).code, 201);
  assert.equal(db.state.history.length, 3);
  assert.equal(db.state.history.at(-1).conId, 7);
  assert.equal(db.state.sales.length, 0);
  assert.equal(db.state.conventions.length, 0);
});

const saleBody = { product: 'Sticker', price: 25, payment: 'Swish', maker: 'T-M', conId: 7 };
const sell = (db, body = saleBody) => invoke(loadRoute('products.js', '/', db.pool), body);

test('registers a sale and updates stock in one transaction, locking the active convention', async () => {
  const db = fakeDatabase();
  assert.equal((await sell(db)).code, 201);
  assert.equal(db.state.sales.length, 3);
  assert.equal(db.state.stock, 4);
  assert.match(db.queries[1].q, /FOR KEY SHARE$/);
  assert.equal(db.queries.at(-1).q, 'COMMIT');
  assert.equal(db.released, 1);
});

test('rejects a sale for an already closed convention', async () => {
  const db = fakeDatabase({ sales: [], conventions: [] });
  assert.equal((await sell(db)).code, 409);
  assert.equal(db.state.sales.length, 0);
  assert.equal(db.state.stock, 5);
  assert.equal(db.queries.at(-1).q, 'ROLLBACK');
});

test('rolls back the sale if the stock update fails', async () => {
  const db = fakeDatabase({ failOn: 'inventory' });
  assert.equal((await sell(db)).code, 500);
  assert.equal(db.state.sales.length, 2);
  assert.equal(db.state.stock, 5);
  assert.equal(db.queries.at(-1).q, 'ROLLBACK');
});

test('still supports sales without a convention', async () => {
  const db = fakeDatabase({ conventions: [] });
  assert.equal((await sell(db, { ...saleBody, conId: null })).code, 201);
  assert.equal(db.state.sales.at(-1).conid, null);
  assert.equal(db.state.stock, 4);
});

test('bildval minskar endast rätt inventory-ID även om två produkter har samma namn', async () => {
  const db = fakeDatabase();
  assert.equal((await sell(db, { ...saleBody, inventoryId: 12 })).code, 201);
  assert.deepEqual(db.state.inventory.map(p => p.quantity), [2,0,0]);
  assert.equal(db.state.sales.at(-1).product, 'Sticker');
  assert.equal(db.state.sales.at(-1).maker, saleBody.maker);
  assert.equal(db.queries.filter(q => q.q.startsWith('UPDATE inventory')).length, 1);
  assert.match(db.queries.find(q => q.q.startsWith('UPDATE inventory')).q, /WHERE id = \$1 AND quantity > 0/);
  assert.equal(db.queries.at(-1).q, 'COMMIT');
});

test('bildval stoppar försäljning när en variant är slutsåld, saknas eller har bytt namn', async () => {
  for (const id of [13, 999, 11]) {
    const db = fakeDatabase();
    const response = await sell(db, { ...saleBody, inventoryId: id, product: id === 11 ? 'Gammalt namn' : 'Sold out' });
    assert.equal(response.code, 409);
    assert.equal(response.body.code, 'INVENTORY_UNAVAILABLE');
    assert.equal(db.state.sales.length, 2);
    assert.deepEqual(db.state.inventory.map(p => p.quantity), [2,1,0]);
    assert.equal(db.queries.at(-1).q, 'ROLLBACK');
  }
});

test('om försäljningens INSERT misslyckas återställs lagersaldot från bildvalet', async () => {
  const db = fakeDatabase({ failOn: 'saleInsert' });
  assert.equal((await sell(db, { ...saleBody, inventoryId: 12 })).code, 500);
  assert.deepEqual(db.state.inventory.map(p => p.quantity), [2,1,0]);
  assert.equal(db.state.sales.length, 2);
  assert.equal(db.queries.at(-1).q, 'ROLLBACK');
});

test('ogiltigt inventory-ID avvisas innan transaktionen börjar', async () => {
  const db = fakeDatabase();
  for (const inventoryId of [-1, [], 0, "abc", 1.5, 2147483648]) {
    assert.equal((await sell(db, { ...saleBody, inventoryId })).code, 400);
  }
  assert.equal(db.queries.length, 0);
});

test('två bildval av sista exemplaret kan inte skapa två försäljningar', async () => {
  const db = fakeDatabase();
  assert.equal((await sell(db, { ...saleBody, inventoryId: 12 })).code, 201);
  assert.equal((await sell(db, { ...saleBody, inventoryId: 12 })).code, 409);
  assert.equal(db.state.sales.length, 3);
  assert.equal(db.state.inventory[1].quantity, 0);
});


// Varianter med samma namn i olika grupper ska få egna namn i försäljning och historik.
test('bildval sparar gruppnamn och variant från databasen och behåller namnet vid arkivering', async () => {
  const db = fakeDatabase({ sales: [] });
  db.state.inventoryGroups = [{ id: 1, name: 'Potion' }, { id: 2, name: 'Val' }];
  db.state.inventory[0] = { id: 11, name: 'Blå', quantity: 2, group_id: 1 };
  db.state.inventory[1] = { id: 12, name: 'Blå', quantity: 1, group_id: 2 };

  const a = await sell(db, { ...saleBody, product: 'Blå', inventoryId: 11, groupName: 'Fel grupp från klienten' });
  const b = await sell(db, { ...saleBody, product: 'Blå', inventoryId: 12 });
  assert.equal(a.code, 201);
  assert.equal(b.code, 201);
  assert.deepEqual(db.state.inventory.map(p => p.quantity), [1, 0, 0]);
  assert.deepEqual(db.state.sales.map(s => s.product), ['Potion – Blå', 'Val – Blå']);
  assert.match(db.queries.find(q => q.q.startsWith('UPDATE inventory')).q, /SELECT g.name FROM inventory_groups AS g WHERE g.id = inventory.group_id/);

  // Ett senare namnbyte i Inventory får inte ändra vad som faktiskt såldes.
  db.state.inventoryGroups[0].name = 'Nytt gruppnamn';
  assert.equal((await archive(db, db.state.sales.map(s => s.id))).code, 201);
  assert.deepEqual(db.state.history.map(s => s.product).sort(), ['Potion – Blå', 'Val – Blå']);
});

test('en lagervariant utan gruppnamn sparas fortfarande med sitt vanliga namn', async () => {
  const db = fakeDatabase({ sales: [] });
  assert.equal((await sell(db, { ...saleBody, inventoryId: 11 })).code, 201);
  assert.equal(db.state.sales[0].product, 'Sticker');
});
