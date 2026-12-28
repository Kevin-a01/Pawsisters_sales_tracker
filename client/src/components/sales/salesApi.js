// Välj API för demo, produktion eller lokal utveckling. Testdata finns i scripts/mock-sales-api.mjs.
const API_BASE_URL =
  import.meta.env.MODE === "sales-demo"
    ? "http://127.0.0.1:5055"
    : import.meta.env.PROD
      ? "https://pawsisterssalestracker-production-529b.up.railway.app"
      : "http://localhost:5000";

export async function salesRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}/api${path}`, options);
  if (!response.ok) {
    const error = new Error(`API-fel (${response.status})`);
    // Befintliga felmeddelanden behålls; särskilda konflikter kan läsas av formuläret.
    try {
      const body = await response.json();
      error.code = body?.code;
    } catch {
      /* API-svaret kan även vara vanlig text. */
    }
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export const jsonRequest = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

// Separata nycklar hindrar demokonvent från att påverka ordinarie försäljning.
const storagePrefix = import.meta.env.MODE === "sales-demo" ? "demo:" : "";

export function rememberConvention(id, title) {
  if (id != null && id !== "none") {
    localStorage.setItem(storagePrefix + "conId", String(id));
    localStorage.setItem(storagePrefix + "conTitle", title || "");
  } else {
    localStorage.removeItem(storagePrefix + "conId");
    localStorage.removeItem(storagePrefix + "conTitle");
  }
}

export const getConvention = () => ({
  id: localStorage.getItem(storagePrefix + "conId"),
  title: localStorage.getItem(storagePrefix + "conTitle") || "",
});
