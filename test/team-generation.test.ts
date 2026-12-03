import { describe, it, expect } from "@jest/globals"
import { getLmsConfig, getRelaunchHint } from "../src/lib/lms"
import {
  getTeamGenerationErrorMessage,
  getTeamGenerationSuccessMessage,
  getTeamsToDisplay,
  parseTeamSet,
} from "../src/lib/team-generation"
import type { TeamSet } from "../src/_temp_types/teamSet"

const lms = getLmsConfig("MOODLE")
const errorMessage = (error: unknown) =>
  getTeamGenerationErrorMessage(error, lms)

const UNKNOWN_ERROR =
  "Something went wrong. Please try again. If the issue persists, please contact support."

describe("getTeamGenerationSuccessMessage", () => {
  it("contains the number of teams", () => {
    expect(getTeamGenerationSuccessMessage(4)).toBe("4 teams generated")
  })

  it("uses the singular for one team", () => {
    expect(getTeamGenerationSuccessMessage(1)).toBe("1 team generated")
  })

  it("works without a number of teams", () => {
    expect(getTeamGenerationSuccessMessage(undefined)).toBe("Teams generated")
  })
})

describe("getTeamGenerationErrorMessage", () => {
  it.each([
    [
      "no_students",
      "This course has no students yet. Import students first.",
    ],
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
    [
      "not_configured",
      "Team generation is not set up. Please contact support.",
    ],
    ["timeout", "Team generation took too long. Please try again."],
  ])("explains %s", (code, message) => {
    expect(errorMessage({ error: "server text", code })).toBe(message)
  })

  it("explains network errors", () => {
    expect(errorMessage(new TypeError("Failed to fetch"))).toBe(
      "The connection to Teamable was lost. Check your team sets before you try again.",
    )
  })

  it("asks to check the result when the answer is not JSON", () => {
    expect(errorMessage(new SyntaxError("Unexpected token <"))).toBe(
      "Teamable did not answer as expected. Check your team sets before you try again.",
    )
  })

  it("asks to relaunch when the backend denies access", () => {
    expect(errorMessage({ detail: "Invalid token." })).toBe(
      getRelaunchHint(lms),
    )
  })

  it.each([
    ["a field", { min_team_size: ["Must be at least 1."] }],
    ["an entry of a list", { priorities: { 0: ["Expected a dictionary."] } }],
  ])("explains an invalid value of %s", (_, error) => {
    expect(errorMessage(error)).toBe(
      "Some settings are invalid. Check the settings and try again.",
    )
  })

  it.each([
    ["an unknown code", { error: "<b>secret</b>", code: "new_code" }],
    ["an inherited property as code", { error: "x", code: "toString" }],
    ["a server text without code", { error: "secret" }],
    ["an empty object", {}],
    ["nothing", undefined],
    ["null", null],
    ["the Error class", Error],
    ["a list", ["secret"]],
  ])("does not show the server text for %s", (_, error) => {
    expect(errorMessage(error)).toBe(UNKNOWN_ERROR)
  })
})

const student = { id: 7, name: "Anna Test" } as TeamSet["unassigned_students"][0]
const teamSet: TeamSet = {
  id: 1,
  name: "Team Set 1",
  teams: [{ id: 2, name: "Team 1", slug: "team-1", members: [student] }],
  unassigned_students: [],
}

describe("parseTeamSet", () => {
  it("returns a team set", () => {
    expect(parseTeamSet(teamSet)).toBe(teamSet)
  })

  it.each([
    ["an error of the backend", { detail: "Not found." }],
    ["a missing list of students", { ...teamSet, unassigned_students: null }],
    ["null", null],
    ["a text", "error"],
  ])("throws for %s", (_, data) => {
    expect(() => parseTeamSet(data)).toThrow("Unexpected team set response")
  })
})

describe("getTeamsToDisplay", () => {
  it("shows only the teams when every student has a team", () => {
    expect(getTeamsToDisplay(teamSet)).toEqual(teamSet.teams)
  })

  it("shows students without a team at the end", () => {
    const teams = getTeamsToDisplay({
      ...teamSet,
      unassigned_students: [student],
    })
    expect(teams).toHaveLength(2)
    expect(teams[1]).toMatchObject({
      slug: "unassigned-students",
      members: [student],
    })
  })
})
