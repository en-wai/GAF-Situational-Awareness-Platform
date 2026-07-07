import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { AiDraftingPage } from "./pages/AiDraftingPage";
import { DashboardPage } from "./pages/DashboardPage";
import { IncidentDetailPage } from "./pages/incidents/IncidentDetailPage";
import { IncidentFormPage } from "./pages/incidents/IncidentFormPage";
import { IncidentsListPage } from "./pages/incidents/IncidentsListPage";
import { LoginPage } from "./pages/LoginPage";
import { MapPage } from "./pages/MapPage";
import { PatrolDetailPage } from "./pages/patrols/PatrolDetailPage";
import { PatrolFormPage } from "./pages/patrols/PatrolFormPage";
import { PatrolsListPage } from "./pages/patrols/PatrolsListPage";
import { ReportsPage } from "./pages/ReportsPage";
import { ProtectedRoute } from "./routes/ProtectedRoute";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/map"
            element={
              <ProtectedRoute>
                <MapPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/incidents"
            element={
              <ProtectedRoute>
                <IncidentsListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/incidents/new"
            element={
              <ProtectedRoute>
                <IncidentFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/incidents/:id"
            element={
              <ProtectedRoute>
                <IncidentDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/incidents/:id/edit"
            element={
              <ProtectedRoute>
                <IncidentFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patrols"
            element={
              <ProtectedRoute>
                <PatrolsListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patrols/new"
            element={
              <ProtectedRoute>
                <PatrolFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patrols/:id"
            element={
              <ProtectedRoute>
                <PatrolDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patrols/:id/edit"
            element={
              <ProtectedRoute>
                <PatrolFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports"
            element={
              <ProtectedRoute>
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ai-drafting"
            element={
              <ProtectedRoute>
                <AiDraftingPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
