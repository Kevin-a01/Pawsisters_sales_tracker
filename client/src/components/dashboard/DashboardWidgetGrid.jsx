// Redigeringsläget ändrar endast ordningen på lokala widget-id:n, aldrig API-data.
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  GripVertical,
  LayoutDashboard,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { primary, secondary } from "../sales/SalesLayout";
import {
  dashboardWidgets,
  defaultWidgetOrder,
  moveWidget,
  readWidgetOrder,
  saveWidgetOrder,
} from "./dashboardLayout";

const labels = Object.fromEntries(
  dashboardWidgets.map(({ id, title }) => [id, title]),
);
const smallButton =
  "inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-[#edcada] bg-white text-[#86546e] hover:bg-[#FEF2F6] focus-visible:outline-2 focus-visible:outline-[#c54477] disabled:opacity-30";

// Behåll 2–3–2-radersstrukturen på större skärmar, även när kort flyttas.
function widthClass(index, total) {
  const last = index === total - 1;
  const medium = last && total % 2 === 1 ? "md:col-span-2 " : "";
  if (index >= 2 && index <= 4 && total >= 5) return medium + "xl:col-span-2";
  if (last && (index === 0 || index === 2 || (index >= 5 && index % 2 === 1)))
    return medium + "xl:col-span-6";
  return medium + "xl:col-span-3";
}

export default function DashboardWidgetGrid({ heading, actions, widgets }) {
  const [saved, setSaved] = useState(readWidgetOrder);
  const [draft, setDraft] = useState(null);
  const [dragView, setDragView] = useState(null);
  const [announcement, setAnnouncement] = useState("");
  const [notice, setNotice] = useState("");
  const gridRef = useRef(null);
  // Pointer capture fungerar med både mus och touch. Hela kortet är dragytan i redigeringsläget.
  const drag = useRef(null);
  const editing = draft !== null;
  const order = draft ?? saved;
  const available = dashboardWidgets.filter(({ id }) => !order.includes(id));

  useEffect(
    () => () => {
      if (drag.current?.frame) cancelAnimationFrame(drag.current.frame);
    },
    [],
  );

  function startEditing() {
    setDraft([...saved]);
    setNotice("");
    setAnnouncement("Redigeringsläge öppnat.");
  }
  function stopDrag() {
    if (drag.current?.frame) cancelAnimationFrame(drag.current.frame);
    drag.current = null;
    setDragView(null);
  }
  function finishEditing(shouldSave) {
    stopDrag();
    if (shouldSave) {
      setSaved([...draft]);
      const success = saveWidgetOrder(draft);
      setNotice(
        success
          ? "Din överblick har sparats."
          : "Layouten är ändrad för stunden, men kunde inte sparas i webbläsaren.",
      );
    } else {
      setNotice("Ändringarna har avbrutits.");
    }
    setDraft(null);
  }
  function move(from, to) {
    if (!to || from === to) return;
    setDraft((current) => moveWidget(current, from, to));
    setAnnouncement(labels[from] + " har flyttats.");
  }
  function step(id, direction) {
    move(id, order[order.indexOf(id) + direction]);
  }
  function hide(id) {
    setDraft((current) => current.filter((value) => value !== id));
    setAnnouncement(labels[id] + " har dolts. Ingen data har tagits bort.");
  }
  function add(id) {
    setDraft((current) => (current.includes(id) ? current : [...current, id]));
    setAnnouncement(labels[id] + " har lagts till.");
  }
  function reset() {
    stopDrag();
    setDraft([...defaultWidgetOrder]);
    setAnnouncement(
      "Standardlayouten har återställts. Spara för att behålla den.",
    );
  }

  // Hitta kortet under pekaren, även när dragytan har pointer capture.
  function findTarget(x, y) {
    const target = document
      .elementFromPoint(x, y)
      ?.closest("[data-dashboard-widget]");
    return target && gridRef.current?.contains(target)
      ? target.dataset.dashboardWidget
      : null;
  }
  function updateTarget() {
    const current = drag.current;
    if (!current) return;
    const target = findTarget(current.x, current.y);
    if (target !== current.target) {
      current.target = target;
      setDragView({ id: current.id, target });
    }
  }
  function autoScroll() {
    if (!drag.current) return;
    const edge = 85;
    const y = drag.current.y;
    const speed =
      y < edge
        ? -Math.ceil(Math.min(edge - y, edge) / 5)
        : y > window.innerHeight - edge
          ? Math.ceil(Math.min(y - window.innerHeight + edge, edge) / 5)
          : 0;
    if (speed) window.scrollBy(0, speed);
    updateTarget();
    drag.current.frame = requestAnimationFrame(autoScroll);
  }
  function startDrag(event, id) {
    if (!editing || !event.isPrimary || event.button !== 0 || drag.current)
      return;
    // Krysset och pilarna ska fungera som knappar, inte starta en dragning.
    const button = event.target.closest("button");
    if (button && !button.hasAttribute("data-drag-handle")) return;

    event.preventDefault();
    if (button) button.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      target: id,
      frame: null,
    };
    setDragView({ id, target: id });
    drag.current.frame = requestAnimationFrame(autoScroll);
  }
  function pointerMove(event) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current.x = event.clientX;
    drag.current.y = event.clientY;
    updateTarget();
  }
  function endDrag(event) {
    if (drag.current?.pointerId !== event.pointerId) return;
    const { id } = drag.current;
    const target = findTarget(event.clientX, event.clientY);
    stopDrag();
    move(id, target);
  }
  function cancelDrag(event) {
    if (drag.current?.pointerId === event.pointerId) stopDrag();
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        {heading}
        <div className="flex flex-wrap gap-2">
          {actions}
          {!editing && (
            <button type="button" className={secondary} onClick={startEditing}>
              <SlidersHorizontal size={17} aria-hidden="true" /> Anpassa
              överblick
            </button>
          )}
        </div>
      </div>
      {notice && !editing && (
        <p role="status" className="mb-4 text-sm text-[#86546e]">
          {notice}
        </p>
      )}
      {editing && (
        <section
          className="mb-4 rounded-2xl border border-[#edcada] bg-white p-3 sm:p-4"
          aria-label="Anpassa widgetar"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 font-bold text-[#86546e]">
                <SlidersHorizontal size={19} aria-hidden="true" /> Anpassa
                widgetar
              </h2>
              <p className="mt-1 text-sm text-[#986c84]">
                Dra var som helst på ett kort till dess nya plats eller använd
                pilarna. Dölj kort med krysset.
              </p>
              <p className="mt-1 text-xs text-[#986c84]">
                Layouten sparas på den här enheten.
              </p>
              <p className="mt-1 text-xs text-[#986c84] md:hidden">
                Scrolla mellan korten eller längs sidans kanter.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={secondary} onClick={reset}>
                <RotateCcw size={16} /> Återställ
              </button>
              <button
                type="button"
                className={secondary}
                onClick={() => finishEditing(false)}
              >
                <X size={16} /> Avbryt
              </button>
              <button
                type="button"
                className={primary}
                onClick={() => finishEditing(true)}
              >
                <Check size={17} /> Spara layout
              </button>
            </div>
          </div>
          <div className="mt-3 border-t border-[#f4e3ef] pt-3">
            <h3 className="mb-2 text-sm font-semibold">Lägg till widget</h3>
            {available.length ? (
              <div className="flex flex-wrap gap-2">
                {available.map(({ id, title }) => (
                  <button
                    type="button"
                    key={id}
                    onClick={() => add(id)}
                    className={secondary}
                  >
                    <Plus size={16} aria-hidden="true" /> {title}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#986c84]">
                Alla widgetar visas redan.
              </p>
            )}
          </div>
        </section>
      )}
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
      {!order.length && (
        <div className="rounded-3xl border border-dashed border-[#edcada] bg-white p-8 text-center">
          <LayoutDashboard
            size={28}
            className="mx-auto mb-2 text-[#a75e81]"
            aria-hidden="true"
          />
          <p className="font-semibold">Inga widgetar visas</p>
          <p className="mt-1 text-sm text-[#986c84]">
            Lägg till de kort ni vill se på överblicken.
          </p>
          {!editing && (
            <button
              type="button"
              className={secondary + " mt-3"}
              onClick={startEditing}
            >
              <Plus size={17} /> Lägg till widget
            </button>
          )}
        </div>
      )}
      <div ref={gridRef} className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        {order.map((id, index) => (
          <div
            key={id}
            data-dashboard-widget={id}
            onPointerDown={(event) => startDrag(event, id)}
            onPointerMove={pointerMove}
            onPointerUp={endDrag}
            onPointerCancel={cancelDrag}
            onLostPointerCapture={cancelDrag}
            className={
              widthClass(index, order.length) +
              " flex min-w-0 flex-col rounded-3xl " +
              (editing
                ? "touch-none cursor-grab select-none active:cursor-grabbing border-2 border-dashed border-[#edcada] bg-[#fce5ed]/50 p-1.5 "
                : "") +
              (dragView?.id === id ? "opacity-55 " : "") +
              (dragView?.target === id && dragView.id !== id
                ? "ring-2 ring-[#c54477] ring-offset-2 "
                : "")
            }
          >
            {editing && (
              <div className="flex flex-wrap items-center gap-1 px-1 pb-1.5">
                <button
                  type="button"
                  aria-label={
                    "Dra " + labels[id] + " (eller använd piltangenter)"
                  }
                  title="Dra för att flytta"
                  className={
                    smallButton +
                    " touch-none cursor-grab select-none active:cursor-grabbing"
                  }
                  data-drag-handle=""
                  onKeyDown={(event) => {
                    if (
                      [
                        "ArrowUp",
                        "ArrowLeft",
                        "ArrowDown",
                        "ArrowRight",
                      ].includes(event.key)
                    ) {
                      event.preventDefault();
                      step(
                        id,
                        ["ArrowUp", "ArrowLeft"].includes(event.key) ? -1 : 1,
                      );
                    }
                  }}
                >
                  <GripVertical size={18} aria-hidden="true" />
                </button>
                <span className="min-w-0 flex-1 break-words text-xs font-semibold">
                  {labels[id]}
                </span>
                <button
                  type="button"
                  className={smallButton}
                  aria-label={"Flytta " + labels[id] + " tidigare"}
                  disabled={index === 0 || !!dragView}
                  onClick={() => step(id, -1)}
                >
                  <ArrowUp size={17} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={smallButton}
                  aria-label={"Flytta " + labels[id] + " senare"}
                  disabled={index === order.length - 1 || !!dragView}
                  onClick={() => step(id, 1)}
                >
                  <ArrowDown size={17} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={smallButton}
                  aria-label={"Dölj " + labels[id]}
                  title="Dölj widget (ingen data tas bort)"
                  disabled={!!dragView}
                  onClick={() => hide(id)}
                >
                  <X size={17} aria-hidden="true" />
                </button>
              </div>
            )}
            {/* I redigeringsläget är innehållet en dragyta, inte navigationslänkar.
                inert gör även länkarna inuti kortet otillgängliga för tangentbord. */}
            <div
              inert={editing}
              className={
                "flex min-w-0 flex-1 flex-col [&>section]:flex-1 " +
                (editing ? "pointer-events-none" : "")
              }
            >
              {widgets[id]}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
