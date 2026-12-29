// Detaljsida för varje enskild lagerrad, även varianter i produktgrupper.
import { useState } from "react";
import {
  ArrowLeft,
  Heart,
  Layers3,
  Pencil,
  Target,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { field, panel, primary, secondary } from "../sales/SalesLayout";
import { money } from "../sales/salesUtils";
import { InventoryImage, MakerMark, StockControls } from "./InventoryCard";
import StockGoalProgress from "./StockGoalProgress";
import { parseStockGoal } from "./inventoryUtils";

export default function InventoryProductDetail({
  product,
  group,
  busy,
  onEdit,
  onDelete,
  onAdjust,
  onSaveGoal,
}) {
  const [goal, setGoal] = useState(String(product.stock_goal ?? ""));
  const [error, setError] = useState("");
  const parsed = parseStockGoal(goal);
  const savedGoal = product.stock_goal ?? null;
  const goalsAvailable = Object.hasOwn(product, "stock_goal");
  async function saveGoal(value) {
    setError("");
    try {
      await onSaveGoal(product.id, value, savedGoal);
      setGoal(String(value ?? ""));
    } catch (error) {
      setError(
        error.message === "API-fel (409)"
          ? "Målet har ändrats. Uppdatera sidan och försök igen."
          : "Kunde inte spara målet. Kontrollera anslutningen.",
      );
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        to={
          group
            ? "/inventory?group=" + encodeURIComponent(group.id)
            : "/inventory"
        }
        className={secondary + " mb-5"}
      >
        <ArrowLeft size={17} />{" "}
        {group ? "Tillbaka till " + group.name : "Tillbaka till Inventering"}
      </Link>
      <section className={panel + " grid min-w-0 gap-5 sm:grid-cols-2"}>
        <InventoryImage
          key={product.image || "placeholder"}
          image={product.image}
          name={product.name}
          category={product.category}
          large
        />
        <div className="min-w-0 self-center">
          <div className="flex flex-wrap items-center gap-2 text-sm text-[#986c84]">
            <MakerMark maker={product.maker} /> {product.category}
          </div>
          <h1 className="mt-3 break-words text-2xl font-bold text-[#86546e]">
            {product.name} ♡
          </h1>
          {group && (
            <Link
              to={"/inventory?group=" + encodeURIComponent(group.id)}
              className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-[#a75e81] hover:underline"
            >
              <Layers3 size={15} /> {group.name}
            </Link>
          )}
          <p className="mt-3 text-xl font-bold">
            {money(Number(product.price))}
          </p>
          <div className="mt-4 rounded-xl bg-[#fef2f6] p-3">
            <p className="mb-2 text-sm font-semibold">Antal i lager</p>
            <StockControls product={product} onAdjust={onAdjust} busy={busy} />
            {Number(product.quantity) === 0 && (
              <p className="mt-2 text-xs font-semibold text-[#9b416b]">
                Slut i lager
              </p>
            )}
          </div>
          <button
            type="button"
            className={secondary + " mt-3"}
            onClick={() => onEdit(product)}
            disabled={busy}
          >
            <Pencil size={16} /> Redigera produkt
          </button>
        </div>
      </section>
      <section className={panel + " mt-4"}>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FCD4DF] text-[#a75e81]">
            <Target size={23} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#86546e]">
              Tillverkningsmål ♡
            </h2>
            <p className="mt-1 text-sm text-[#986c84]">
              Hur många vill ni ha färdiga inför nästa konvent?
            </p>
          </div>
        </div>
        <StockGoalProgress product={product} />
        {savedGoal === null && goalsAvailable && (
          <p className="mt-3 text-sm text-[#986c84]">Inget mål satt ännu.</p>
        )}
        {goalsAvailable ? (
          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (parsed !== undefined && parsed !== savedGoal && !busy)
                saveGoal(parsed);
            }}
          >
            <label
              htmlFor="stock-goal"
              className="mb-1.5 block text-sm font-semibold"
            >
              Önskat antal i lager
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="stock-goal"
                className={field + " min-w-0 sm:max-w-44"}
                inputMode="numeric"
                placeholder="T.ex. 10"
                value={goal}
                disabled={busy}
                onChange={(e) => {
                  setGoal(e.target.value);
                  setError("");
                }}
              />
              <button
                type="submit"
                className={primary}
                disabled={busy || parsed === undefined || parsed === savedGoal}
              >
                <Heart size={16} /> Spara mål
              </button>
              {savedGoal !== null && (
                <button
                  type="button"
                  className={secondary}
                  disabled={busy}
                  onClick={() => saveGoal(null)}
                >
                  Ta bort mål
                </button>
              )}
            </div>
            <p className="mt-2 text-xs text-[#986c84]">
              Målet blockerar inte försäljning. När saldot ändras räknas antalet
              kvar att göra om automatiskt.
            </p>
            {parsed === undefined && (
              <p role="alert" className="mt-2 text-sm text-red-800">
                Ange ett positivt heltal.
              </p>
            )}
            {error && (
              <p role="alert" className="mt-2 text-sm text-red-800">
                {error}
              </p>
            )}
          </form>
        ) : (
          <p className="mt-3 rounded-xl bg-[#fcebdc] p-3 text-sm text-[#89532d]">
            Tillverkningsmål är inte tillgängliga än. Lägg till stock_goal i
            databasen för att aktivera funktionen.
          </p>
        )}
      </section>
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          className={secondary + " text-[#a75e81]"}
          onClick={() => onDelete(product)}
          disabled={busy}
        >
          <Trash2 size={16} /> Ta bort produkt
        </button>
      </div>
    </div>
  );
}
