/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { Dashboard } from "./pages/Dashboard";
import { Prospectos } from "./pages/Prospectos";
import { Seguimiento } from "./pages/Seguimiento";
import { Configuracion } from "./pages/Configuracion";
import { ProposalViewer } from "./pages/ProposalViewer";
import { AuthProvider } from "./components/AuthContext";
import { SettingsProvider } from "./components/SettingsContext";

export default function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <Router>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/prospectos" element={<Prospectos />} />
              <Route path="/seguimiento" element={<Seguimiento />} />
              <Route path="/configuracion" element={<Configuracion />} />
            </Route>
            <Route path="/view-proposal/:prospectId" element={<ProposalViewer />} />
          </Routes>
        </Router>
      </SettingsProvider>
    </AuthProvider>
  );
}
