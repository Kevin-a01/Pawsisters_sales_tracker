// Fristående registrering. Samma SalesForm används inne på försäljningssidan.
import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import SalesLayout from "../components/sales/SalesLayout";
import SalesForm from "../components/sales/SalesForm";

export default function AddProduct() {
  const navigate = useNavigate();
  useEffect(() => { document.title = "Lägg till produkt"; }, []);
  return <SalesLayout>
    <div className="mx-auto max-w-xl">
      <Link to="/sales-tracker" className="mb-4 inline-block text-sm font-medium text-[#a75e81]">Tillbaka till försäljning</Link>
      <SalesForm onSaved={state => navigate("/sales-tracker", {state})} />
    </div>
  </SalesLayout>;
}
