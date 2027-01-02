// Använder samma API-bas som försäljning, även i sales-demo.
import { jsonRequest, salesRequest } from "../sales/salesApi";

export const getExpenses = () => salesRequest("/expenses");
export const createExpense = (values) =>
  salesRequest("/expenses", jsonRequest("POST", values));
export const updateExpense = (item, values) =>
  salesRequest(
    "/expenses/" + encodeURIComponent(item.id),
    jsonRequest("PUT", { ...values, version: item.version }),
  );
export const deleteExpense = (item) =>
  salesRequest(
    "/expenses/" + encodeURIComponent(item.id),
    jsonRequest("DELETE", { version: item.version }),
  );
