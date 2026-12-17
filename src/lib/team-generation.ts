import type { Team } from "../_temp_types/team"
import type { TeamSet } from "../_temp_types/teamSet"
import { getRelaunchHint, type LmsConfig } from "./lms"
import { formatBackendError } from "./team-formation"

/** Response of POST courses/{id}/generate_teams/. */
export interface GenerateTeamsResponse {
  team_set_id: number;
  num_teams?: number;
}

const UNKNOWN_ERROR_MESSAGE =
  "Something went wrong. Please try again. If the issue persists, please contact support."

/** Codes of a failed team generation, TeamGenerationErrorCode in the backend. */
export type TeamGenerationErrorCode =
  | "no_students"
  | "invalid_input"
  | "already_running"
  | "unavailable"
  | "invalid_result"
  | "not_configured"
  | "timeout"

// a new code of the backend needs a text here, otherwise the type check fails
const ERROR_MESSAGES: Record<TeamGenerationErrorCode, string> = {
  no_students: "This course has no students yet. Import students first.",
  invalid_input:
    "Teams can't be generated with these settings. Change the settings and try again.",
  // the lock also stays for a few minutes if the backend stopped during the generation
  already_running:
    "Teams are already being generated for this course. Check your team sets in a few minutes. If no new team set appears, try again.",
  unavailable: "Team generation is currently unavailable. Please try again later.",
  invalid_result:
    "The generated teams were invalid. Nothing was saved. Please try again.",
  not_configured: "Team generation is not set up. Please contact support.",
  timeout: "Team generation took too long. Please try again.",
}

/**
 * Codes whose text the backend writes for the lecturer, e.g. "This course has no
 * projects." Texts of other errors can be technical, there the fixed text is shown.
 */
const CODES_WITH_TEXT_FOR_USERS: ReadonlySet<TeamGenerationErrorCode> =
  new Set<TeamGenerationErrorCode>(["invalid_input"])

const isTeamGenerationErrorCode = (
  code: unknown,
): code is TeamGenerationErrorCode =>
  typeof code === "string" &&
  Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, code)

export const getTeamGenerationSuccessMessage = (numTeams?: number) => {
  if (numTeams === undefined) return "Teams generated"
  return numTeams === 1 ? "1 team generated" : `${numTeams} teams generated`
}

/**
 * Explains a failed request to generate teams. Texts of the server are only shown for
 * invalid settings: from the serializer and with a code in CODES_WITH_TEXT_FOR_USERS.
 * Other texts may be technical.
 */
export const getTeamGenerationErrorMessage = (
  error: unknown,
  lms: LmsConfig,
): string => {
  // fetch failed. The backend may still finish and save the teams.
  if (error instanceof TypeError) {
    return "The connection to Teamable was lost. Check your team sets before you try again."
  }
  // not JSON, e.g. the timeout page of a proxy. The teams may be saved here as well.
  if (error instanceof SyntaxError) {
    return "Teamable did not answer as expected. Check your team sets before you try again."
  }
  if (!isRecord(error)) return UNKNOWN_ERROR_MESSAGE

  if ("code" in error) {
    const { code, error: text } = error
    if (!isTeamGenerationErrorCode(code)) return UNKNOWN_ERROR_MESSAGE
    if (
      CODES_WITH_TEXT_FOR_USERS.has(code) &&
      typeof text === "string" &&
      text.trim()
    ) {
      return text
    }
    return ERROR_MESSAGES[code]
  }
  // Django REST framework, e.g. not logged in or no access to the course
  if (typeof error.detail === "string") return getRelaunchHint(lms)

  // serializer errors: lists of texts per field, nested for the entries of a list
  const fieldErrors = Object.values(error)
  if (
    fieldErrors.length > 0 &&
    fieldErrors.every((value) => Array.isArray(value) || isRecord(value))
  ) {
    return (
      formatBackendError(error) ??
      "Some settings are invalid. Check the settings and try again."
    )
  }
  return UNKNOWN_ERROR_MESSAGE
}

/**
 * Starts the team generation unless one is already running, and returns a promise for
 * its response. A second start is rejected at once, without calling the backend.
 *
 * - isRunning has to check the current state, not the state of the last render: a
 *   double click comes before the next render.
 * - mutate is called with callbacks for this start only. They are not called once the
 *   page that started it is left, then the promise stays pending.
 */
export const startTeamGeneration = <TResponse, TRequest>(
  isRunning: () => boolean,
  mutate: (
    request: TRequest,
    callbacks: {
      onSuccess: (response: TResponse) => void;
      onError: (error: unknown) => void;
    },
  ) => void,
  request: TRequest,
): Promise<TResponse> => {
  return new Promise((resolve, reject) => {
    if (isRunning()) {
      reject(new Error("Team generation is already running."))
      return
    }
    mutate(request, { onSuccess: resolve, onError: reject })
  })
}

/** The team set does not exist, or it belongs to another course. */
export class TeamSetNotFoundError extends Error {
  constructor() {
    super("Team set not found")
    this.name = "TeamSetNotFoundError"
  }
}

/**
 * Loads a team set like the default query function does, but keeps a 404
 * apart: trying again cannot help there. Other answers go to parseTeamSet.
 */
export const fetchTeamSet = async (
  path: string,
  authHeader?: { Authorization: string },
): Promise<unknown> => {
  const res = await fetch(
    `${process.env.BACKEND_BASE_URI}/api/v1/${path}/`,
    { headers: { ...(authHeader ?? {}) } },
  )
  if (res.status === 404) throw new TeamSetNotFoundError()
  return res.json()
}

/** Retries like TanStack Query does by default, except for a missing team set. */
export const retryTeamSetQuery = (failureCount: number, error: unknown) =>
  !(error instanceof TeamSetNotFoundError) && failureCount < 3

export const parseTeamSet = (data: unknown): TeamSet => {
  if (
    !isRecord(data) ||
    !Array.isArray(data.teams) ||
    !Array.isArray(data.unassigned_students)
  ) {
    throw new Error("Unexpected team set response")
  }
  return data as unknown as TeamSet
}

/** The teams, followed by the students without a team if there are any. */
export const getTeamsToDisplay = (teamSet: TeamSet): Team[] => {
  if (teamSet.unassigned_students.length === 0) return teamSet.teams
  // todo: do this better
  const unassignedStudentTeam: Team = {
    id: 1,
    name: "Unassigned Students",
    slug: "unassigned-students",
    members: teamSet.unassigned_students,
  }
  return [...teamSet.teams, unassignedStudentTeam]
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
