"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Application, CertificateType, OfficerUser } from "@/types/application";
import LoginScreen from "@/components/LoginScreen";
import Header from "@/components/Header";
import PriorityQueue from "@/components/PriorityQueue";
import ApplicationList from "@/components/ApplicationList";
import ApplicationDetail from "@/components/ApplicationDetail";
import NewApplicationModal from "@/components/NewApplicationModal";

const SESSION_KEY = "janaseva_officer_session";

export default function HomePage() {
  const [user, setUser] = useState<OfficerUser | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showEnglish, setShowEnglish] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      if (saved) {
        setUser(JSON.parse(saved));
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/applications");
      const data = await res.json();
      if (Array.isArray(data.applications)) {
        setApplications(data.applications);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchApplications();
    }
  }, [user]);

  const handleLogin = (officer: OfficerUser) => {
    setUser(officer);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(officer));
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    setUser(null);
    setSelectedAppId(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  };

  const handleResetDemo = async () => {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset" }),
    });
    const data = await res.json();
    if (Array.isArray(data.applications)) {
      setApplications(data.applications);
      setSelectedAppId(null);
    }
  };

  const handleCreateApplication = async (payload: {
    certificateType: CertificateType;
    applicantName: string;
    fatherOrSpouseName: string;
    mobile: string;
    village: string;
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

  const handleUpdatedApp = (updated: Application) => {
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
        if (statusFilter === "active") {
          return app.status === "pending" || app.status === "in_progress";
        }
        if (statusFilter === "urgent") {
          return (
            (app.status === "pending" || app.status === "in_progress") &&
            (app.daysRemaining <= 1 || app.step1.mismatchFlag)
          );
        }
        if (statusFilter !== "all" && app.status !== statusFilter) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          return (
            app.applicantName.toLowerCase().includes(q) ||
            app.sakalaId.toLowerCase().includes(q) ||
            app.village.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [applications, statusFilter, typeFilter, searchQuery]);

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
        showEnglish={showEnglish}
        onToggleEnglish={() => setShowEnglish((v) => !v)}
        onNewApplication={() => setShowNewModal(true)}
        onResetDemo={handleResetDemo}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {selectedApp ? (
          <ApplicationDetail
            application={selectedApp}
            user={user}
            showEnglish={showEnglish}
            onBack={() => setSelectedAppId(null)}
            onUpdated={handleUpdatedApp}
          />
        ) : (
          <div className="space-y-5">
            <PriorityQueue
              applications={applications}
              statusFilter={statusFilter}
              typeFilter={typeFilter}
              searchQuery={searchQuery}
              showEnglish={showEnglish}
              onStatusFilter={setStatusFilter}
              onTypeFilter={setTypeFilter}
              onSearchChange={setSearchQuery}
              onSelectApp={(app) => setSelectedAppId(app.id)}
            />

            {loading ? (
              <div className="bg-white rounded-2xl border border-[#E5E0D5] p-10 text-center text-sm text-[#64748B]">
                ಅರ್ಜಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...
              </div>
            ) : (
              <ApplicationList
                applications={filteredApplications}
                selectedId={selectedAppId || undefined}
                showEnglish={showEnglish}
                onSelect={(app) => setSelectedAppId(app.id)}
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
