// Sidornas adresser. Här kopplas varje URL till rätt React-komponent.
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import AddProduct from "./pages/AddProduct";
import SalesDetail from "./pages/SalesDetail";
import SalesTracker from "./SalesTracker";
import Inventory from "./pages/Inventory";
import StartPage from "./StartPage";
import CalendarDetailPage from "./pages/CalendarDetailPage";
import AddMonthlyNotes from "./pages/AddMonthlyNotes";
import AddEvent from "./pages/AddEvent";
import AddTask from "./pages/AddTask";
import AddInvItem from "./pages/AddInvItem";
import ConYear from "./pages/ConYear";
import SalesArchive from "./pages/SalesArchive";
import Commissions from "./pages/Commissions";

function App() {
  return (
    <>
      <Router>
        <Routes>
          <Route path="/" element={<StartPage />} />
          <Route path="/sales-tracker" element={<SalesTracker />} />
          <Route path="/sales-archive" element={<SalesArchive />} />
          <Route path="/add-product" element={<AddProduct />} />
          <Route path="/sales-details/:conId" element={<SalesDetail />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/commissions" element={<Commissions />} />
          <Route path="/calendar/:date" element={<CalendarDetailPage />} />
          <Route path="/add-monthly-note" element={<AddMonthlyNotes />} />
          <Route path="/calendar/:date/edit/:eventId" element={<AddEvent />} />
          <Route path="/calendar/:date/add-event" element={<AddEvent />} />
          <Route path={`/add-task/:date`} element={<AddTask />} />
          <Route path="/add-new-item" element={<AddInvItem />} />
          <Route path={`/year/:year`} element={<ConYear />} />
        </Routes>
      </Router>
    </>
  );
}

export default App;
