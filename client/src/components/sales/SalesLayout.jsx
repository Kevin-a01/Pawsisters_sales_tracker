import { createElement } from "react";
import { NavLink } from "react-router-dom";
import {
  Archive,
  CalendarDays,
  Heart,
  Package,
  ShoppingBag,
} from "lucide-react";

const links = [
  { to: "/sales-tracker", text: "Försäljning", Icon: ShoppingBag },
  { to: "/sales-archive", text: "Lagring", Icon: Archive },
  { to: "/", text: "Kalender", Icon: CalendarDays },
  { to: "/inventory", text: "Inventory", Icon: Package },
];

export default function SalesLayout({ children, section = "sales" }) {
  return (
    <div className="min-h-screen bg-[#FEF2F6] text-[#79536b]">
      <header className="border-b border-[#FCD4DF] bg-white/80">
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-7">
          <div className="flex items-center justify-between gap-3">
            <NavLink to="/sales-tracker" className="flex items-center gap-3">
              <img
                src={import.meta.env.BASE_URL + "pawsisters-logo.webp"}
                alt="Pawsisters logotyp"
                className="h-14 w-14 rounded-2xl object-contain sm:h-16 sm:w-16"
              />
              <div>
                <span className="block text-2xl font-bold tracking-tight text-[#86546e] sm:text-3xl">
                  Pawsisters <span className="text-[#F4538B]">♡</span>
                </span>
                <span className="text-sm text-[#986c84]">
                  Our little sales tracker
                </span>
              </div>
            </NavLink>
            <Heart
              className="hidden text-[#F4538B] sm:block"
              size={25}
              aria-hidden="true"
            />
          </div>
          <nav aria-label="Huvudmeny" className="mt-4 flex flex-wrap gap-2">
            {links.map(({ to, text, Icon }, i) => {
<<<<<<< HEAD
              const selected =
                (i === 0 && section === "sales") ||
                (i === 1 && section === "archive") ||
                (i === 2 && section === "calendar");
              return (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/"}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors sm:px-4 ${selected ? "bg-[#FCD4DF] text-[#86546e]" : "text-[#986c84] hover:bg-[#FEF2F6]"}`}
                >
                  {createElement(Icon, { size: 17, "aria-hidden": true })}
                  {text}
                </NavLink>
              );
=======
              const selected = (i === 0 && section === "sales") || (i === 1 && section === "archive") || (i === 2 && section === "calendar") || (i === 3 && section === "inventory");
              return <NavLink key={to} to={to} end={to === "/"} className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors sm:px-4 ${selected ? "bg-[#FCD4DF] text-[#86546e]" : "text-[#986c84] hover:bg-[#FEF2F6]"}`}>{createElement(Icon, {size:17,"aria-hidden":true})}{text}</NavLink>;
>>>>>>> 9123cff5bdc0efc0ad90bd218d57ea59042f7748
            })}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-7 sm:py-8">
        {children}
      </main>
      <footer className="flex flex-wrap items-center justify-center gap-2 px-4 pb-8 text-sm text-[#986c84]">
        <Heart size={14} aria-hidden="true" /> Made with love for Pawsisters{" "}
        <span aria-hidden="true">·</span>
        <a
          className="hover:underline"
          href="https://www.instagram.com/pawsisters.shop"
          target="_blank"
          rel="noreferrer"
        >
          Instagram
        </a>
        <span aria-hidden="true">·</span>
        <a
          className="hover:underline"
          href="https://www.tiktok.com/@pawsisters.shop"
          target="_blank"
          rel="noreferrer"
        >
          TikTok
        </a>
      </footer>
    </div>
  );
}

export const panel =
  "rounded-3xl border border-[#FCD4DF] bg-white p-4 shadow-sm sm:p-5";
export const field =
  "w-full rounded-xl border border-[#edcada] bg-white px-3 py-2.5 text-sm text-[#79536b] outline-none placeholder:text-[#b68b9e] focus:border-[#F4538B] focus:ring-2 focus:ring-pink-100";
export const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#c54477] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#a93663] disabled:cursor-not-allowed disabled:opacity-50";
export const secondary =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#edcada] bg-white px-3 py-2.5 text-sm font-medium text-[#86546e] hover:bg-[#FEF2F6] disabled:cursor-not-allowed disabled:opacity-40";
