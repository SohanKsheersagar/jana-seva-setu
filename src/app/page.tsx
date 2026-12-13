"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ApplicationDTO,
  CertificateType,
  OfficerUser,
  UserRole,
} from "@/types/application";
import { useTranslations } from "@/i18n/I18nProvider";
import LoginScreen from "@/components/LoginScreen";
import Header from "@/components/Header";
import PriorityQueue from "@/components/PriorityQueue";
import ApplicationList from "@/components/ApplicationList";
import ApplicationDetail from "@/components/ApplicationDetail";
import NewApplicationModal from "@/components/NewApplicationModal";

function isSameDay(iso?: string | null): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export default function HomePage() {
  const { t } = useTranslations();
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  const [user, setUser] = useState<OfficerUser | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [applications, setApplications] = useState<ApplicationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState("");
  const resetInFlightRef = useRef(false);

  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [stepFilter, setStepFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewModal, setShowNewModal] = useState(false);

  const selectApp = (id: string | null) => {
    setSelectedAppId(id);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (id) {
        url.searchParams.set("app", id);
      } else {
        url.searchParams.delete("app");
      }
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const appParam = new URLSearchParams(window.location.search).get("app");
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (data.user) {
          setUser(data.user);
          if (appParam) {
            setSelectedAppId(appParam);
          }
        }
      } catch {
        // Ignore session check failure
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/applications");
        const data = await res.json();
        if (!res.ok) {
          if (!cancelled) {
            setGlobalError(data.error || tRef.current("errors.loadApps"));
          }
          return;
        }
        if (!cancelled) {
          setGlobalError("");
          if (Array.isArray(data.applications)) {
            setApplications(data.applications);
          }
        }
      } catch {
        if (!cancelled) {
          setGlobalError(tRef.current("errors.loadAppsNetwork"));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleLogin = (officer: OfficerUser) => {
    setUser(officer);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    selectApp(null);
  };

  const handleSwitchRole = async (role: UserRole) => {
    if (switchingRole) return;
    setSwitchingRole(true);
    setGlobalError("");
    try {
      const res = await fetch("/api/auth/switch-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setGlobalError(t("errors.switchRole"));
        return;
      }
      setUser(data.user);
    } catch {
      setGlobalError(t("errors.switchRoleNetwork"));
    } finally {
      setSwitchingRole(false);
    }
  };

  const handleResetDemo = async () => {
    if (resetInFlightRef.current) return;
    resetInFlightRef.current = true;
    setResetting(true);
    setLoading(true);
    setGlobalError("");
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset" }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.applications)) {
        setGlobalError(t("errors.resetDemo"));
        return;
      }
      setApplications(data.applications);
      selectApp(null);
      setStatusFilter("all");
      setTypeFilter("all");
      setStepFilter("all");
      setSearchQuery("");
    } catch {
      setGlobalError(t("errors.resetDemoNetwork"));
    } finally {
      resetInFlightRef.current = false;
      setResetting(false);
      setLoading(false);
    }
  };

  const handleCreateApplication = async (payload: {
    certificateType: CertificateType;
    applicantName: string;
    fatherOrSpouseName: string;
    mobile: string;
    village: string;
    taluk: string;
    district: string;
    declaredAnnualIncome: number;
    casteCategory?: string;
    yearsOfResidence?: number;
    purposeKn: string;
  }) => {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.application) {
      throw new Error(t("errors.createApp"));
    }
    setApplications((prev) => [data.application, ...prev]);
    selectApp(data.application.id);
  };

  const handleUpdatedApp = (updated: ApplicationDTO) => {
    setApplications((prev) =>
      prev.map((a) => (a.id === updated.id ? updated : a))
    );
  };

  const filteredApplications = useMemo(() => {
    return applications
      .filter((app) => {
        if (typeFilter !== "all" && app.certificateType !== typeFilter) {
          return false;
        }
        if (stepFilter !== "all" && String(app.currentStep) !== stepFilter) {
          return false;
        }
        if (statusFilter === "urgent") {
          if (
            !(
              app.status === "PENDING" &&
              (app.daysRemaining <= 2 || app.step1MismatchFlag)
            )
          ) {
            return false;
          }
        } else if (statusFilter === "completed_today") {
          if (
            !(
              (app.status === "APPROVED" ||
                app.status === "REJECTED" ||
                app.status === "RETURNED") &&
              isSameDay(app.step3DecidedAt || app.updatedAt)
            )
          ) {
            return false;
          }
        } else if (statusFilter !== "all" && app.status !== statusFilter) {
          return false;
        }

        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          return (
            app.applicantName.toLowerCase().includes(q) ||
            (app.applicantNameEn || "").toLowerCase().includes(q) ||
            app.rdNumber.toLowerCase().includes(q) ||
            app.sakalaId.toLowerCase().includes(q) ||
            app.village.toLowerCase().includes(q) ||
            (app.villageEn || "").toLowerCase().includes(q) ||
            app.taluk.toLowerCase().includes(q) ||
            (app.talukEn || "").toLowerCase().includes(q) ||
            app.district.toLowerCase().includes(q) ||
            (app.districtEn || "").toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status === "PENDING" && b.status !== "PENDING") return -1;
        if (a.status !== "PENDING" && b.status === "PENDING") return 1;
        return a.daysRemaining - b.daysRemaining;
      });
  }, [applications, statusFilter, typeFilter, stepFilter, searchQuery]);

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedAppId) || null,
    [applications, selectedAppId]
  );

  if (!hydrated) {
    return null;
  }

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <Header
        user={user}
        switchingRole={switchingRole}
        resetting={resetting}
        onSwitchRole={handleSwitchRole}
        onNewApplication={() => setShowNewModal(true)}
        onResetDemo={handleResetDemo}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {globalError && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {globalError}
          </div>
        )}
        {selectedApp ? (
          <ApplicationDetail
            key={selectedApp.id}
            application={selectedApp}
            user={user}
            onBack={() => selectApp(null)}
            onUpdated={handleUpdatedApp}
          />
        ) : (
          <div className="space-y-5">
            <PriorityQueue
              applications={applications}
              user={user}
              statusFilter={statusFilter}
              typeFilter={typeFilter}
              stepFilter={stepFilter}
              searchQuery={searchQuery}
              onStatusFilter={setStatusFilter}
              onTypeFilter={setTypeFilter}
              onStepFilter={setStepFilter}
              onSearchChange={setSearchQuery}
              onSelectApp={(app) => selectApp(app.id)}
            />

            {loading ? (
              <div className="bg-white rounded-2xl border border-[#E5E0D5] p-10 text-center text-sm text-[#64748B]">
                {t("dashboard.loadingApps")}
              </div>
            ) : (
              <ApplicationList
                applications={filteredApplications}
                selectedId={selectedAppId || undefined}
                onSelect={(app) => selectApp(app.id)}
              />
            )}
          </div>
        )}
      </main>

      {showNewModal && (
        <NewApplicationModal
          onClose={() => setShowNewModal(false)}
          onCreate={handleCreateApplication}
        />
      )}
    </div>
  );
}
