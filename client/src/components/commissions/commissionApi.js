// Samma API-bas och demoläge som resten av Sales Tracker.
import { jsonRequest, salesRequest } from "../sales/salesApi";

export const getCommissions = () => salesRequest("/commissions");
export const createCommission = (data) =>
  salesRequest("/commissions", jsonRequest("POST", data));
export const updateCommission = (item, data) =>
  salesRequest(
    "/commissions/" + encodeURIComponent(item.id),
    jsonRequest("PUT", { ...data, version: item.version }),
  );
export const archiveCommission = (item) =>
  salesRequest(
    "/commissions/" + encodeURIComponent(item.id) + "/archive",
    jsonRequest("POST", { version: item.version }),
  );
export const restoreCommission = (item) =>
  salesRequest(
    "/commissions/" + encodeURIComponent(item.id) + "/restore",
    jsonRequest("POST", { version: item.version }),
  );
export const deleteCommission = (item) =>
  salesRequest(
    "/commissions/" + encodeURIComponent(item.id),
    jsonRequest("DELETE", { version: item.version }),
  );
