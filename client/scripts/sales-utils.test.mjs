// Testar öresavrundning, kombinerade betalsätt och historik över flera dagar.
import test from "node:test";
import assert from "node:assert/strict";
import { filterSales, groupArchives, makerTotal, paymentTotals, sumSales } from "../src/components/sales/salesUtils.js";

const sales=[
  {id:1,product:"Cat",price:"30.01",payment:"Swish",maker:"T-M"},
  {id:2,product:"Dog",price:"50",payment:"Swish, Kort",maker:"M"},
  {id:3,product:"Moon",price:"19.99",payment:"Kontant",maker:"T"},
];
test("currency and shared makers reconcile",()=>{
  assert.equal(sumSales(sales),100);
  assert.equal(makerTotal(sales,"T"),35);
  assert.equal(makerTotal(sales,"M"),65);
});
test("multi-payment sales counted once and searchable by each method",()=>{
  const amounts=Object.fromEntries(paymentTotals(sales).map(x=>[x.name,x.amount]));
  assert.deepEqual(amounts,{Swish:30.01,Kort:0,Kontant:19.99,"Kombinerade / övriga":50});
  assert.equal(filterSales(sales,{payment:"Kort"}).length,1);
  assert.equal(filterSales(sales,{query:"CAT",maker:"T-M"}).length,1);
});
test("archive groups the same event across dates",()=>{
  const grouped=groupArchives([{...sales[0],conId:2,title:"Event",date:"2025-01-02"},{...sales[1],conId:2,title:"Event",date:"2025-01-01",end_date:"2025-01-03"}]);
  assert.equal(grouped.length,1); assert.equal(grouped[0].date,"2025-01-01"); assert.equal(grouped[0].endDate,"2025-01-03"); assert.equal(grouped[0].sales.length,2);
});
