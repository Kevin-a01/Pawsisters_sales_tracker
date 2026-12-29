// Formulär för en ny lagerprodukt med bild, pris och antal.
import { useEffect, useRef, useState } from "react";
import {
  Link,
  useNavigate,
  useLocation,
  useSearchParams,
} from "react-router-dom";
import {
  Flower2,
  Heart,
  HeartHandshake,
  ImagePlus,
  PackagePlus,
  Sparkles,
  Target,
} from "lucide-react";
import SalesLayout, {
  field,
  panel,
  primary,
  secondary,
} from "../components/sales/SalesLayout";
import {
  addInventoryItem,
  getInventoryGroups,
} from "../components/inventory/inventoryApi";
import {
  inventoryCategories,
  parseInventoryNumbers,
  parseStockGoal,
} from "../components/inventory/inventoryUtils";
import StockGoalProgress from "../components/inventory/StockGoalProgress";

const makers = [
  {
    name: "T",
    Icon: Sparkles,
    active: "border-[#9677bf] bg-[#eae1fa]",
    color: "text-[#76569f]",
  },
  {
    name: "M",
    Icon: Flower2,
    active: "border-[#bd946f] bg-[#fcebdc]",
    color: "text-[#99653d]",
  },
  {
    name: "T+M",
    Icon: HeartHandshake,
    active: "border-[#7aaf91] bg-[#e2f1e7]",
    color: "text-[#507e66]",
  },
];

export default function AddInvItem() {
  const [params] = useSearchParams();
  const { state } = useLocation();
  const requestedGroup = params.get("group") || "";
  const [form, setForm] = useState({
    name: "",
    category: inventoryCategories.includes(state?.category)
      ? state.category
      : "",
    // Nya planerade produkter kan börja på noll; detta är ett faktiskt värde, inte en placeholder.
    quantity: "0",
    price: String(state?.price ?? ""),
    maker: makers.some((item) => item.name === state?.maker) ? state.maker : "",
    group_id: requestedGroup,
    stock_goal: "",
  });
  const [hasGoal, setHasGoal] = useState(false);
  const [groups, setGroups] = useState([]);
  const [groupsReady, setGroupsReady] = useState(false);
  const [groupsError, setGroupsError] = useState(false);
  const [image, setImage] = useState(null);
  const imageInput = useRef(null);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState("");
  const navigate = useNavigate();
  const values = parseInventoryNumbers(form.price, form.quantity);
  const goal = hasGoal ? parseStockGoal(form.stock_goal) : null;
  const goalValid = !hasGoal || typeof goal === "number";
  const selectedGroup = groups.find(
    (group) => String(group.id) === form.group_id,
  );
  // Kontrollera fälten uttryckligen. 0 i lager är inte samma sak som ett tomt fält.
  const saveBlockers = [
    !form.name.trim() && "produktnamn",
    !form.category && "kategori",
    !form.maker && "maker",
    !parseInventoryNumbers(form.price, "0") && "giltigt pris",
    !parseInventoryNumbers("0", form.quantity) &&
      "giltigt lagerantal (0 eller mer)",
    !goalValid && "giltigt tillverkningsmål (minst 1)",
    Boolean(form.group_id) && !selectedGroup && "giltig produktgrupp",
    Boolean(imageError) && "giltig bild eller välj att fortsätta utan bild",
  ].filter(Boolean);
  const canSave = !saving && values !== null && saveBlockers.length === 0;
  const returnPath = requestedGroup
    ? "/inventory?group=" + encodeURIComponent(requestedGroup)
    : "/inventory";

  useEffect(() => {
    let cancelled = false;
    getInventoryGroups()
      .then((data) => {
        if (!cancelled) setGroups(data);
      })
      .catch(() => {
        if (!cancelled) setGroupsError(true);
      })
      .finally(() => {
        if (!cancelled) setGroupsReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.title = "Pawsisters – Ny lagerprodukt";
  }, []);
  useEffect(() => {
    if (!image) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const update = (name, value) =>
    setForm((previous) => ({ ...previous, [name]: value }));

  // Hantera bildval och lokal förhandsvisning.
  function chooseImage(e) {
    const file = e.target.files?.[0];
    setImageError("");
    if (!file) {
      setImage(null);
      return;
    }
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setImage(null);
      setImageError("Välj en bild i JPG- eller PNG-format.");
      e.target.value = "";
      return;
    }
    setImage(file);
  }

  function clearImage() {
    setImage(null);
    setImageError("");
    if (imageInput.current) imageInput.current.value = "";
  }

  // Skicka formulärvärden med eller utan en produktbild till lagret.
  async function submit(e) {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError("");
    try {
      const data = new FormData();
      data.append("name", form.name.trim());
      data.append("category", form.category);
      data.append("quantity", String(values.quantity));
      data.append("price", String(values.price));
      data.append("maker", form.maker);
      if (image) data.append("image", image);
      if (form.group_id) data.append("group_id", form.group_id);
      // Skicka endast målet när det är aktiverat och giltigt.
      if (hasGoal) data.append("stock_goal", String(goal));
      await addInventoryItem(data);
      navigate(
        form.group_id
          ? "/inventory?group=" + encodeURIComponent(form.group_id)
          : "/inventory",
      );
    } catch (error) {
      setError(
        error.code === "STOCK_GOAL_MIGRATION_REQUIRED"
          ? "Tillverkningsmål kräver kolumnen stock_goal i databasen. Avmarkera målet eller kör migreringen först."
          : "Kunde inte spara produkten. Kontrollera anslutningen och bilden.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <SalesLayout section="inventory">
      <div className="mx-auto max-w-2xl">
        <Link to={returnPath} className={secondary + " mb-5"}>
          {requestedGroup
            ? "Tillbaka till produktgruppen"
            : "Tillbaka till Inventory"}
        </Link>
        <section className={panel}>
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FCD4DF] text-[#a75e81]">
              <PackagePlus size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#86546e]">
                {requestedGroup ? "Ny variant ♡" : "Ny lagerprodukt ♡"}
              </h1>
              <p className="mt-1 text-sm text-[#986c84]">
                {selectedGroup
                  ? selectedGroup.name + " · eget lagersaldo och pris"
                  : "Lägg till en produkt i inventeringen."}
              </p>
            </div>
          </div>
          <form className="space-y-4" onSubmit={submit}>
            <div>
              <label
                htmlFor="inv-name"
                className="mb-1.5 block text-sm font-semibold"
              >
                Produktnamn
              </label>
              <input
                id="inv-name"
                className={field}
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder={
                  requestedGroup
                    ? "T.ex. Vaporeon Sticker"
                    : "T.ex. Strawberry Sticker"
                }
                required
              />
            </div>
            <div>
              <label
                htmlFor="inv-group"
                className="mb-1.5 block text-sm font-semibold"
              >
                Produktgrupp (valfritt)
              </label>
              <select
                id="inv-group"
                className={field}
                value={form.group_id}
                disabled={!groupsReady}
                onChange={(e) => update("group_id", e.target.value)}
              >
                <option value="">Ingen grupp (fristående)</option>
                {form.group_id && !selectedGroup && (
                  <option value={form.group_id}>
                    {groupsReady ? "Gruppen saknas" : "Laddar grupp…"}
                  </option>
                )}
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </select>
              {groupsError ? (
                <p className="mt-1 text-xs text-[#986c84]">
                  Grupper är inte tillgängliga. Du kan fortfarande skapa en
                  fristående produkt.
                </p>
              ) : requestedGroup &&
                groupsReady &&
                !selectedGroup &&
                form.group_id ? (
                <p role="alert" className="mt-1 text-xs text-red-800">
                  Gruppen finns inte längre. Välj en annan grupp eller
                  fristående.
                </p>
              ) : (
                <p className="mt-1 text-xs text-[#986c84]">
                  Skriv ett unikt produktnamn för varje variant så att
                  försäljningen kan matcha rätt lagerrad.
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="inv-category"
                className="mb-1.5 block text-sm font-semibold"
              >
                Kategori
              </label>
              <select
                id="inv-category"
                className={field}
                value={form.category}
                onChange={(e) => update("category", e.target.value)}
                required
              >
                <option value="">Välj kategori</option>
                {inventoryCategories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="inv-price"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Pris (kr)
                </label>
                <input
                  id="inv-price"
                  className={field}
                  inputMode="decimal"
                  placeholder="0"
                  value={form.price}
                  onChange={(e) => update("price", e.target.value)}
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="inv-quantity"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Antal i lager
                </label>
                <input
                  id="inv-quantity"
                  className={field}
                  inputMode="numeric"
                  placeholder="Ange antal"
                  value={form.quantity}
                  onChange={(e) => update("quantity", e.target.value)}
                  aria-describedby="inv-quantity-help"
                  required
                />
                <p
                  id="inv-quantity-help"
                  className="mt-1 text-xs text-[#986c84]"
                >
                  0 är okej för produkter ni ännu inte tillverkat.
                </p>
              </div>
            </div>
            {/* Ett tillverkningsmål är valfritt även när en ny variant skapas. */}
            <div className="rounded-2xl border border-[#FCD4DF] bg-[#FEF2F6] p-3 sm:p-4">
              <label className="flex cursor-pointer items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCD4DF] text-[#a75e81]">
                  <Target size={20} aria-hidden="true" />
                </div>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">
                    Sätt ett tillverkningsmål
                  </span>
                  <span className="mt-1 block text-xs text-[#986c84]">
                    Valfritt mål inför nästa konvent
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={hasGoal}
                  onChange={(e) => setHasGoal(e.target.checked)}
                  disabled={saving}
                  className="h-5 w-5 shrink-0 accent-[#c54477]"
                />
              </label>
              {hasGoal && (
                <div className="mt-4 border-t border-[#edcada] pt-3">
                  <label
                    htmlFor="inv-stock-goal"
                    className="mb-1.5 block text-sm font-semibold"
                  >
                    Önskat antal i lager
                  </label>
                  <input
                    id="inv-stock-goal"
                    className={field}
                    inputMode="numeric"
                    placeholder="T.ex. 10"
                    value={form.stock_goal}
                    onChange={(e) => update("stock_goal", e.target.value)}
                    required
                    disabled={saving}
                    aria-invalid={goal === undefined}
                  />
                  {goal === undefined && (
                    <p role="alert" className="mt-2 text-sm text-red-800">
                      Ange ett positivt heltal.
                    </p>
                  )}
                  {goalValid && values && (
                    <StockGoalProgress
                      product={{ stock_goal: goal, quantity: values.quantity }}
                      compact
                    />
                  )}
                </div>
              )}
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Maker</legend>
              <div className="grid grid-cols-3 gap-2">
                {makers.map((item) => (
                  <button
                    type="button"
                    key={item.name}
                    aria-pressed={form.maker === item.name}
                    onClick={() => update("maker", item.name)}
                    className={`flex min-w-0 flex-col items-center gap-2 rounded-xl border-2 p-3 font-semibold ${item.color} ${form.maker === item.name ? item.active : "border-[#f6e5ed] bg-white hover:bg-[#FEF2F6]"}`}
                  >
                    <item.Icon size={22} />
                    {item.name}
                  </button>
                ))}
              </div>
            </fieldset>
            <div>
              <label
                htmlFor="inv-image"
                className="mb-2 block text-sm font-semibold"
              >
                Produktbild (valfritt)
              </label>
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#d99ab8] bg-[#FEF2F6] p-4 sm:flex-row">
                {preview ? (
                  <img
                    src={preview}
                    alt="Förhandsvisning av produktbild"
                    className="h-24 w-24 shrink-0 rounded-xl bg-white object-contain"
                  />
                ) : (
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-white text-[#ae6b8c]">
                    <ImagePlus size={30} />
                  </div>
                )}
                <div className="w-full min-w-0 flex-1">
                  <input
                    id="inv-image"
                    ref={imageInput}
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={chooseImage}
                    className="block w-full text-sm text-[#986c84] file:mr-2 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:font-semibold file:text-[#86546e]"
                  />
                  <p className="mt-2 text-xs text-[#986c84]">
                    JPG eller PNG. Utan bild visas en kategorisymbol i
                    Inventeringen.
                  </p>
                  {image && (
                    <p className="mt-1 break-all text-xs text-[#986c84]">
                      {image.name}
                    </p>
                  )}
                  {(image || imageError) && (
                    <button
                      type="button"
                      className={secondary + " mt-2"}
                      onClick={clearImage}
                      disabled={saving}
                    >
                      {image ? "Ta bort vald bild" : "Fortsätt utan bild"}
                    </button>
                  )}
                </div>
              </div>
              {imageError && (
                <p role="alert" className="mt-2 text-sm text-red-800">
                  {imageError}
                </p>
              )}
            </div>
            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 p-3 text-sm text-red-800"
              >
                {error}
              </p>
            )}
            {/*  {!saving && saveBlockers.length > 0 && (
              <p id="inventory-save-help" className="text-sm text-[#986c84]">
                För att spara, fyll i: {saveBlockers.join(", ")}.
              </p>
            )} */}
            <button
              type="submit"
              className={primary + " w-full"}
              aria-describedby={
                saveBlockers.length > 0 ? "inventory-save-help" : undefined
              }
              disabled={!canSave}
            >
              <Heart size={17} /> {saving ? "Sparar…" : "Spara produkt"}
            </button>
          </form>
        </section>
      </div>
    </SalesLayout>
  );
}
