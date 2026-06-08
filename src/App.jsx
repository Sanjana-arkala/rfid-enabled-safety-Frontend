import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Workers from "./pages/Workers";
import Alerts from "./pages/Alerts";
import RollCall from "./pages/RollCall";
import Readers from "./pages/Readers";
import Zones from "./pages/Zones";
import TrackingHistory from "./pages/TrackingHistory";
import Reports from "./pages/Reports";
import PathReplay from "./pages/PathReplay";
import SystemHealth from "./pages/SystemHealth";
import ZoneEditor from "./pages/ZoneEditor";
import AuditLogs from "./pages/AuditLogs";

import FacilityMap from "./components/FacilityMap";

import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";

import Notifications from "./pages/Notifications";

import Analytics from "./pages/Analytics";

import HeatmapPage from "./pages/HeatmapPage";

import Tracking from "./pages/Tracking";


function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login" element={<Login />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Dashboard />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/workers"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Workers />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/alerts"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Alerts />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/rollcall"
          element={
            <ProtectedRoute>
              <MainLayout>
                <RollCall />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/readers"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Readers />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/zones"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Zones />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/tracking-history"
          element={
            <ProtectedRoute>
              <MainLayout>
                <TrackingHistory />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/path-replay"
          element={
            <ProtectedRoute>
              <MainLayout>
                <PathReplay />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/facility-map"
          element={
            <ProtectedRoute>
              <MainLayout>
                <div>
                  <h1 style={{ color: "white", fontSize: "36px", marginTop: 0 }}>
                    Facility Map
                  </h1>

                  <p style={{ color: "#94a3b8" }}>
                    Live 2D facility map with zone layout and worker markers.
                  </p>

                  <FacilityMap />
                </div>
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Reports />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/heatmap"
          element={
            <ProtectedRoute>
              <MainLayout>
                <HeatmapPage />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/system-health"
          element={
            <ProtectedRoute>
              <MainLayout>
                <SystemHealth />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Notifications />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Analytics />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/tracking"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Tracking />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/zone-editor"
          element={
            <ProtectedRoute>
              <MainLayout>
                <ZoneEditor />
              </MainLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/audit-logs"
          element={
            <ProtectedRoute>
              <MainLayout>
                <AuditLogs />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;