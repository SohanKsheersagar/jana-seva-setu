"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ApplicationDTO,
  CertificateType,
  LanguageMode,
  OfficerUser,
  UserRole,
} from "@/types/application";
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
  const [user, setUser] = useState<OfficerUser | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [applications, setApplications] = useState<ApplicationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [stepFilter, setStepFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [lang, setLang] = useState<LanguageMode>("kn");
  const [showNewModal, setShowNewModal] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (data.user) {
          setUser(data.user);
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
        if (!cancelled && Array.isArray(data.applications)) {
          setApplications(data.applications);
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
    setSelectedAppId(null);
  };

  const handleSwitchRole = async (role: UserRole) => {
    setSwitchingRole(true);
    try {
      const res = await fetch("/api/auth/switch-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
      }
    } finally {
      setSwitchingRole(false);
    }
  };

  const handleResetDemo = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset" }),
      });
      const data = await res.json();
      if (Array.isArray(data.applications)) {
        setApplications(data.applications);
        setSelectedAppId(null);
        setStatusFilter("all");
        setTypeFilter("all");
        setStepFilter("all");
      }
    } finally {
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
    if (data.application) {
      setApplications((prev) => [data.application, ...prev]);
      setSelectedAppId(data.application.id);
    }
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
            app.rdNumber.toLowerCase().includes(q) ||
            app.sakalaId.toLowerCase().includes(q) ||
            app.village.toLowerCase().includes(q) ||
            app.taluk.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        // Pending apps first, sorted by Sakala SLA urgency (daysRemaining ascending)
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
    return (
      <LoginScreen
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === "kn" ? "en" : "kn"))}
        onLogin={handleLogin}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <Header
        user={user}
        lang={lang}
        switchingRole={switchingRole}
        onToggleLang={() => setLang((prev) => (prev === "kn" ? "en" : "kn"))}
        onSwitchRole={handleSwitchRole}
        onNewApplication={() => setShowNewModal(true)}
        onResetDemo={handleResetDemo}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {selectedApp ? (
          <ApplicationDetail
            key={`${selectedApp.id}-${selectedApp.updatedAt}`}
            application={selectedApp}
            user={user}
            lang={lang}
            onBack={() => setSelectedAppId(null)}
            onUpdated={handleUpdatedApp}
          />
        ) : (
          <div className="space-y-5">
            <PriorityQueue
              applications={applications}
              user={user}
              lang={lang}
              statusFilter={statusFilter}
              typeFilter={typeFilter}
              stepFilter={stepFilter}
              searchQuery={searchQuery}
              onStatusFilter={setStatusFilter}
              onTypeFilter={setTypeFilter}
              onStepFilter={setStepFilter}
              onSearchChange={setSearchQuery}
              onSelectApp={(app) => setSelectedAppId(app.id)}
            />

            {loading ? (
              <div className="bg-white rounded-2xl border border-[#E5E0D5] p-10 text-center text-sm text-[#64748B]">
                {lang === "en"
                  ? "Loading applications from PostgreSQL..."
                  : "PostgreSQL ನಿಂದ ಅರ್ಜಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ..."}
              </div>
            ) : (
              <ApplicationList
                applications={filteredApplications}
                selectedId={selectedAppId || undefined}
                lang={lang}
                onSelect={(app) => setSelectedAppId(app.id)}
              />
            )}
          </div>
        )}
      </main>

      {showNewModal && (
        <NewApplicationModal
          lang={lang}
          onClose={() => setShowNewModal(false)}
          onCreate={handleCreateApplication}
        />
      )}
    </div>
  );
}
