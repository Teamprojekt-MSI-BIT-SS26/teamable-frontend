import type { LmsType } from "../_temp_types/organization"

export interface LmsFeatures {
  importStudents: boolean;
  importGradebook: boolean;
  optInQuiz: boolean;
  exportTeams: boolean;
}

export interface LmsConfig {
  /** Display name, usable after a preposition ("from Canvas", "from your LMS"). */
  name: string;
  features: LmsFeatures;
}

const LMS_CONFIGS: Record<LmsType, LmsConfig> = {
  CANVAS: {
    name: "Canvas",
    features: {
      importStudents: true,
      importGradebook: true,
      optInQuiz: true,
      exportTeams: true,
    },
  },
  MOODLE: {
    name: "Moodle",
    features: {
      importStudents: true,
      importGradebook: false,
      optInQuiz: false,
      exportTeams: false,
    },
  },
}

const FALLBACK_LMS_CONFIG: LmsConfig = {
  name: "your LMS",
  features: {
    importStudents: true,
    importGradebook: false,
    optInQuiz: false,
    exportTeams: false,
  },
}

export const getLmsConfig = (lmsType: string | null | undefined): LmsConfig => {
  if (lmsType && Object.prototype.hasOwnProperty.call(LMS_CONFIGS, lmsType)) {
    return LMS_CONFIGS[lmsType as LmsType]
  }
  return FALLBACK_LMS_CONFIG
}

export const getUnavailableHint = (lms: LmsConfig) =>
  `Not yet available for courses in ${lms.name}.`

export const getRelaunchHint = (lms: LmsConfig) =>
  `Please relaunch Teamable from ${lms.name}. If the issue persists, please contact support.`
