import { Navigate, Route, Routes } from "react-router-dom";
import { MigrationLanding } from "../features/dashboard/MigrationLanding";

/** Until the audited cookie session contract is implemented, no privileged admin pages are exposed. */
export function App() {
  return <Routes>
    <Route path="/" element={<MigrationLanding />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
