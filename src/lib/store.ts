import fs from "fs";
import path from "path";
import { Application, CertificateType } from "@/types/application";
import { SEED_APPLICATIONS } from "@/data/seedApplications";
import { CERTIFICATE_LABELS } from "@/data/officers";

const STORE_PATH = path.join("/tmp", "janaseva-setu-store.json");

let memoryCache: Application[] | null = null;

function cloneSeed(): Application[] {
  return JSON.parse(JSON.stringify(SEED_APPLICATIONS)) as Application[];
}

export function readApplications(): Application[] {
  if (memoryCache) {
    return memoryCache;
  }
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as Application[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryCache = parsed;
        return parsed;
      }
    }
  } catch {
    // Fallback to seed if /tmp read fails
  }
  const seeded = cloneSeed();
  writeApplications(seeded);
  return seeded;
}

export function writeApplications(apps: Application[]): void {
  memoryCache = apps;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(apps, null, 2), "utf-8");
  } catch {
    // Ignore write error in read-only environments; memoryCache remains active
  }
}

export function getApplicationById(id: string): Application | undefined {
  return readApplications().find((app) => app.id === id);
}

export function updateApplication(updated: Application): Application {
  const apps = readApplications();
  const idx = apps.findIndex((a) => a.id === updated.id);
  if (idx === -1) {
    apps.unshift(updated);
  } else {
    apps[idx] = updated;
  }
  writeApplications(apps);
  return updated;
}

export interface CreateApplicationInput {
  certificateType: CertificateType;
  applicantName: string;
  fatherOrSpouseName: string;
  mobile: string;
  aadhaarLast4: string;
  rationCardNo: string;
  village: string;
  declaredAnnualIncome: number;
  casteCategory?: string;
  yearsOfResidence?: number;
  purposeKn: string;
}

export function createApplication(input: CreateApplicationInput): Application {
  const apps = readApplications();
  const now = new Date().toISOString();
  const num = Math.floor(4300 + Math.random() * 5000);
  const slaDays = CERTIFICATE_LABELS[input.certificateType].slaDays;

  const newApp: Application = {
    id: `app-${Date.now()}`,
    sakalaId: `SAK-MND-2026-0${num}`,
    certificateType: input.certificateType,
    applicantName: input.applicantName,
    fatherOrSpouseName: input.fatherOrSpouseName,
    mobile: input.mobile,
    aadhaarLast4: input.aadhaarLast4 || "0000",
    rationCardNo: input.rationCardNo || "MND-NEW-1002",
    village: input.village || "ಕಿಕ್ಕೇರಿ",
    hobli: "ಕಿಕ್ಕೇರಿ",
    taluk: "ಕೆ.ಆರ್. ಪೇಟೆ",
    district: "ಮಂಡ್ಯ",
    declaredAnnualIncome: input.declaredAnnualIncome || 120000,
    casteCategory: input.casteCategory,
    yearsOfResidence: input.yearsOfResidence,
    purposeKn: input.purposeKn || "ಸರ್ಕಾರಿ ಸೇವೆ",
    submittedAt: now,
    slaDaysTotal: slaDays,
    daysRemaining: slaDays,
    priorityReasonKn: "ಹೊಸ ಅರ್ಜಿ — ದಾಖಲೆ ಪರಿಶೀಲನೆ ಬಾಕಿ",
    currentStep: 1,
    status: "pending",
    documents: [
      {
        id: `doc-${Date.now()}-1`,
        nameKn: "ಆಧಾರ್ ಕಾರ್ಡ್",
        nameEn: "Aadhaar Card",
        extractedSummary: `${input.applicantName}, ${input.village}, ಕೆ.ಆರ್. ಪೇಟೆ`,
        status: "pending",
      },
      {
        id: `doc-${Date.now()}-2`,
        nameKn:
          input.certificateType === "caste"
            ? "ಶಾಲಾ ವರ್ಗಾವಣೆ ಪ್ರಮಾಣಪತ್ರ (TC)"
            : input.certificateType === "domicile"
            ? "ಮತದಾರರ ಚೀಟಿ / ಮನೆ ತೆರಿಗೆ ರಸೀದಿ"
            : "ಪಡಿತರ ಚೀಟಿ / ಆದಾಯ ದಾಖಲೆ",
        nameEn: "Supporting Document",
        extractedSummary: `${input.village} ಗ್ರಾಮದ ದಾಖಲೆ ಪ್ರತಿ ಲಗತ್ತಿಸಲಾಗಿದೆ`,
        status: "pending",
      },
    ],
    step1: {
      completed: false,
      remarks: "",
      mismatchFlag: false,
    },
    step2: {
      completed: false,
      visitDate: "",
      locationTag: `${input.village} (ಕಿಕ್ಕೇರಿ ಹೋಬಳಿ)`,
      witnessName: "",
      witnessRelation: "ನೆರೆಹೊರೆಯವರು",
      roughNotes: "",
      mahajarReport: "",
      observedIncomeOrStatus: "",
    },
    step3: {
      completed: false,
      eligibilityVerified: false,
      riRecommendation: "",
      remarks: "",
    },
    step4: {
      completed: false,
      decisionRemarks: "",
      citizenSmsDraft: "",
    },
    history: [
      {
        id: `h-${Date.now()}`,
        timestamp: now,
        actorName: `ಗ್ರಾಮ ಒನ್ ಕೇಂದ್ರ (${input.village})`,
        actorRoleKn: "ನಾಗರಿಕ ಸೇವಾ ಕೇಂದ್ರ",
        step: 1,
        actionKn: "ಅರ್ಜಿ ಸಲ್ಲಿಕೆ",
        actionEn: "Application Submitted",
        details: `${CERTIFICATE_LABELS[input.certificateType].kn} ಅರ್ಜಿ ದಾಖಲಾಗಿದೆ.`,
      },
    ],
  };

  apps.unshift(newApp);
  writeApplications(apps);
  return newApp;
}

export function resetApplications(): Application[] {
  const seeded = cloneSeed();
  writeApplications(seeded);
  return seeded;
}
