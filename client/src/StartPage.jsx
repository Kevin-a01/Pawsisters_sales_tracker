// Kalendersidan visar kalendern inuti den gemensamma menyn i SalesLayout.
import Calender from "./components/Calender";
import SalesLayout from "./components/sales/SalesLayout";

export default function StartPage() {
  return (
    <SalesLayout section="calendar">
      <Calender />
    </SalesLayout>
  );
}
