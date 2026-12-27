// Lageranrop. FormData används bara när en bild ska laddas upp.
import { jsonRequest, salesRequest } from "../sales/salesApi";

export const getInventory = () => salesRequest("/inventory");
export const addInventoryItem = (formData) =>
  salesRequest("/inventory", { method: "POST", body: formData });
export const updateInventoryItem = (id, fields) =>
  salesRequest(
    "/inventory/" + encodeURIComponent(id),
    fields instanceof FormData
      ? { method: "PUT", body: fields }
      : jsonRequest("PUT", fields),
  );
export const adjustInventoryStock = (id, delta) =>
  salesRequest(
    "/inventory/" + encodeURIComponent(id) + "/adjust-stock",
    jsonRequest("POST", { delta }),
  );
export const deleteInventoryItem = (id) =>
  salesRequest("/inventory/" + encodeURIComponent(id), { method: "DELETE" });
