import type { Team } from "../_temp_types/team"
import type { TeamSet } from "../_temp_types/teamSet"
import { getRelaunchHint, type LmsConfig } from "./lms"

/** Parameters of POST courses/{id}/generate_teams/. The backend has a default for each. */
export interface GenerateTeamsParams {
  algorithm_type?: "priority" | "weight" | "social" | "random";
  min_team_size?: number;
  max_team_size?: number;
  total_teams?: number;
  /** A single attribute, same as attributes: [attribute]. */
  attribute?: number;
  attributes?: number[];
  /** Only for the priority algorithm, most important first. */
  priorities?: Record<string, unknown>[];
}

export interface GenerateTeamsResponse {
  team_set_id: number;
  num_teams?: number;
}

const UNKNOWN_ERROR_MESSAGE =
  "Something went wrong. Please try again. If the issue persists, please contact support."

const ERROR_MESSAGES = new Map<unknown, string>([
  ["no_students", "This course has no students yet. Import students first."],
  [
    "team_size_mismatch",
    "The number of students doesn't fit the team size and the number of teams. Import more students or change the settings.",
  ],
  [
    "invalid_input",
    "Teams can't be generated with these settings. Change the settings and try again.",
  ],
  [
    "unavailable",
    "Team generation is currently unavailable. Please try again later.",
  ],
  [
    "invalid_result",
    "The generated teams were invalid. Nothing was saved. Please try again.",
  ],
  ["not_configured", "Team generation is not set up. Please contact support."],
  ["timeout", "Team generation took too long. Please try again."],
])

export const getTeamGenerationSuccessMessage = (numTeams?: number) => {
  if (numTeams === undefined) return "Teams generated"
  return numTeams === 1 ? "1 team generated" : `${numTeams} teams generated`
}

/**
 * Explains a failed request to generate teams. Texts of the server are not shown,
 * because they may be technical.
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
    return ERROR_MESSAGES.get(error.code) ?? UNKNOWN_ERROR_MESSAGE
  }
  // Django REST framework, e.g. not logged in or no access to the course
  if (typeof error.detail === "string") return getRelaunchHint(lms)

  // serializer errors: lists of texts per field, nested for the entries of a list
  const fieldErrors = Object.values(error)
  if (
    fieldErrors.length > 0 &&
    fieldErrors.every((value) => Array.isArray(value) || isRecord(value))
  ) {
    return "Some settings are invalid. Check the settings and try again."
  }
  return UNKNOWN_ERROR_MESSAGE
}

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
