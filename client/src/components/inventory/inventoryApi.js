// Lageranrop. Nya produkter skickas med bild som FormData, ändringar som JSON.
import { jsonRequest, salesRequest } from "../sales/salesApi";

export const getInventory = () => salesRequest("/inventory");
export const addInventoryItem = (formData) => salesRequest("/inventory", { method: "POST", body: formData });
export const updateInventoryItem = (id, fields) => salesRequest("/inventory/" + encodeURIComponent(id), jsonRequest("PUT", fields));
export const deleteInventoryItem = (id) => salesRequest("/inventory/" + encodeURIComponent(id), { method: "DELETE" });
