// Testar lagervärden, filter och giltiga ändringar av pris och antal.
import test from "node:test";
import assert from "node:assert/strict";
import { filterInventory, groupInventory, inventoryTotals, parseInventoryNumbers, stockStatus } from "../src/components/inventory/inventoryUtils.js";

const products=[
  {id:1,name:"Bunny Sticker",maker:"T",category:"Stickers",quantity:"3",price:"30.50"},
  {id:2,name:"Pin",maker:"M",category:"Pins",quantity:0,price:"89.99"},
  {id:3,name:"Art Print",maker:"T+M",category:"Övrigt",quantity:10,price:50},
];
test("inventory values handle numeric strings without concatenation",()=>{
  assert.deepEqual(inventoryTotals(products),{quantity:13,ore:59150,low:2});
});
test("filtering keeps original T+M maker and matches stock state",()=>{
  assert.deepEqual(filterInventory(products,{maker:"T+M"}),[products[2]]);
  assert.deepEqual(filterInventory(products,{query:"BUNNY",category:"Stickers",stock:"low"}),[products[0]]);
  assert.equal(stockStatus(0),"empty");
  assert.equal(stockStatus(5),"low");
  assert.equal(stockStatus(6),"available");
});
test("valid edit accepts zero and decimal comma, rejects negative or fractional quantities",()=>{
  assert.deepEqual(parseInventoryNumbers("34,50","0"),{price:34.5,quantity:0});
  assert.equal(parseInventoryNumbers("","2"),null);
  assert.equal(parseInventoryNumbers("10","1.5"),null);
  assert.equal(parseInventoryNumbers("-5","1"),null);
});
test("group order uses inventory maker values and does not mutate input",()=>{
  assert.deepEqual(groupInventory([products[2],products[0],products[1]]).map(g=>g.maker),["T","M","T+M"]);
  assert.equal(products[0].name,"Bunny Sticker");
});
