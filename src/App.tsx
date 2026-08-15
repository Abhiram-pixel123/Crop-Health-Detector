import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { LanguageProvider } from "@/i18n/LanguageProvider";
import { AuthProvider } from "@/hooks/useAuth";
import PublicLayout from "@/components/layout/PublicLayout";
import AppLayout from "@/components/layout/AppLayout";
import ProtectedRoute from "@/components/layout/ProtectedRoute";

import Landing from "./pages/public/Landing";
import Features from "./pages/public/Features";
import HowItWorks from "./pages/public/HowItWorks";
import About from "./pages/public/About";
import Pricing from "./pages/public/Pricing";
import Contact from "./pages/public/Contact";
import Demo from "./pages/public/Demo";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import AuthCallback from "./pages/auth/AuthCallback";

import Dashboard from "./pages/app/Dashboard";
import Onboarding from "./pages/app/Onboarding";
import PlantDoctor from "./pages/app/PlantDoctor";
import Farms from "./pages/app/Farms";
import Crops from "./pages/app/Crops";
import CropDetail from "./pages/app/CropDetail";
import Scans from "./pages/app/Scans";
import ScanDetail from "./pages/app/ScanDetail";
import Weather from "./pages/app/Weather";
import Assistant from "./pages/app/Assistant";
import Reports from "./pages/app/Reports";
import Market from "./pages/app/Market";
import Settings from "./pages/app/Settings";

import AdminRoute from "@/components/layout/AdminRoute";
import AdminLayout from "@/components/layout/AdminLayout";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminFarms from "./pages/admin/AdminFarms";
import AdminCrops from "./pages/admin/AdminCrops";
import AdminScans from "./pages/admin/AdminScans";
import AdminAiModels from "./pages/admin/AdminAiModels";
import AdminDiseases from "./pages/admin/AdminDiseases";
import AdminKnowledgeBase from "./pages/admin/AdminKnowledgeBase";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminSubscriptions from "./pages/admin/AdminSubscriptions";
import AdminSystemHealth from "./pages/admin/AdminSystemHealth";
import AdminAuditLogs from "./pages/admin/AdminAuditLogs";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminProfile from "./pages/admin/AdminProfile";

import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Landing />} />
                <Route path="/features" element={<Features />} />
                <Route path="/how-it-works" element={<HowItWorks />} />
                <Route path="/about" element={<About />} />
                <Route path="/pricing" element={<Pricing />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/demo" element={<Demo />} />
              </Route>

              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/auth/callback" element={<AuthCallback />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/app" element={<AppLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="onboarding" element={<Onboarding />} />
                  <Route path="plant-doctor" element={<PlantDoctor />} />
                  <Route path="farms" element={<Farms />} />
                  <Route path="crops" element={<Crops />} />
                  <Route path="crops/:id" element={<CropDetail />} />
                  <Route path="scans" element={<Scans />} />
                  <Route path="scans/:id" element={<ScanDetail />} />
                  <Route path="weather" element={<Weather />} />
                  <Route path="assistant" element={<Assistant />} />
                  <Route path="reports" element={<Reports />} />
                  <Route path="market" element={<Market />} />
                  <Route path="settings" element={<Settings />} />
                </Route>
              </Route>

              <Route path="/admin/login" element={<AdminLogin />} />
              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboard />} />
                  <Route path="users" element={<AdminUsers />} />
                  <Route path="farms" element={<AdminFarms />} />
                  <Route path="crops" element={<AdminCrops />} />
                  <Route path="scans" element={<AdminScans />} />
                  <Route path="ai-models" element={<AdminAiModels />} />
                  <Route path="diseases" element={<AdminDiseases />} />
                  <Route path="knowledge-base" element={<AdminKnowledgeBase />} />
                  <Route path="notifications" element={<AdminNotifications />} />
                  <Route path="subscriptions" element={<AdminSubscriptions />} />
                  <Route path="system-health" element={<AdminSystemHealth />} />
                  <Route path="audit-logs" element={<AdminAuditLogs />} />
                  <Route path="settings" element={<AdminSettings />} />
                  <Route path="profile" element={<AdminProfile />} />
                </Route>
              </Route>

              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
