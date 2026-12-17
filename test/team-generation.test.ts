import { afterEach, describe, it, expect, jest } from "@jest/globals"
import { MutationObserver, QueryClient } from "@tanstack/react-query"
import { getLmsConfig, getRelaunchHint } from "../src/lib/lms"
import {
  getTeamGenerationErrorMessage,
  getTeamGenerationSuccessMessage,
  getTeamsToDisplay,
  fetchTeamSet,
  parseTeamSet,
  retryTeamSetQuery,
  startTeamGeneration,
  TeamSetNotFoundError,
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
      "already_running",
      "Teams are already being generated for this course. Check your team sets in a few minutes. If no new team set appears, try again.",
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
    [
      "a field",
      { max_team_size: ["The team sizes do not fit the 10 students."] },
      "The team sizes do not fit the 10 students.",
    ],
    [
      "an entry of a list",
      { criteria: { 0: { attribute: ["Unknown attribute."] } } },
      "Unknown attribute.",
    ],
  ])("shows the text of the backend for an invalid value of %s", (_, error, message) => {
    expect(errorMessage(error)).toBe(message)
  })

  it("explains invalid values without a text", () => {
    expect(errorMessage({ min_team_size: [] })).toBe(
      "Some settings are invalid. Check the settings and try again.",
    )
  })

  it("shows the text of the backend for settings that do not fit the course", () => {
    expect(
      errorMessage({ error: "This course has no projects.", code: "invalid_input" }),
    ).toBe("This course has no projects.")
  })

  it.each([
    ["without a text", { code: "invalid_input" }],
    ["with an empty text", { error: " ", code: "invalid_input" }],
    ["with a text that is not a string", { error: ["x"], code: "invalid_input" }],
  ])("explains settings that do not fit %s", (_, error) => {
    expect(errorMessage(error)).toBe(
      "Teams can't be generated with these settings. Change the settings and try again.",
    )
  })

  it("prefers the code to the text of the backend for other errors", () => {
    expect(
      errorMessage({ error: "The API returned 2 teams: secret", code: "invalid_result" }),
    ).toBe(
      "The generated teams were invalid. Nothing was saved. Please try again.",
    )
  })

  it.each([
    ["an unknown code", { error: "<b>secret</b>", code: "new_code" }],
    ["a removed code", { error: "secret", code: "team_size_mismatch" }],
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

describe("startTeamGeneration", () => {
  // a real QueryClient, so that the test also covers how TanStack Query counts
  // running mutations
  const queryClient = new QueryClient()
  const cleanups: (() => void)[] = []

  afterEach(() => {
    cleanups.splice(0).forEach((cleanup) => cleanup())
    queryClient.clear()
  })

  /** A page of the course that can start the team generation. */
  const openPage = (courseId: number) => {
    const answers: {
      resolve: (response: { team_set_id: number }) => void;
      reject: (error: unknown) => void;
    }[] = []
    const mutationFn = jest.fn(
      () =>
        new Promise<{ team_set_id: number }>((resolve, reject) => {
          answers.push({ resolve, reject })
        }),
    )
    const mutationKey = ["generate-teams", courseId]
    const observer = new MutationObserver<
      { team_set_id: number },
      unknown,
      { name: string }
    >(queryClient, { mutationKey, mutationFn, networkMode: "always" })
    // a mounted page listens to its mutation
    cleanups.push(observer.subscribe(() => undefined))

    const generate = (request: { name: string }) =>
      startTeamGeneration(
        () => queryClient.isMutating({ mutationKey }) > 0,
        (variables, callbacks) => {
          // like useMutation().mutate, which ignores the returned promise
          observer.mutate(variables, callbacks).catch(() => undefined)
        },
        request,
      )
    /** Waits until the request reached the backend: TanStack calls mutationFn later. */
    const request = async (index: number) => {
      await new Promise((resolve) => setTimeout(resolve, 0))
      return answers[index]
    }
    const resolve = async (index: number, response: { team_set_id: number }) =>
      (await request(index)).resolve(response)
    const reject = async (index: number, error: unknown) =>
      (await request(index)).reject(error)
    return { generate, mutationFn, resolve, reject }
  }

  it("resolves with the response of the backend", async () => {
    const page = openPage(1)
    const result = page.generate({ name: "a" })
    await page.resolve(0, { team_set_id: 5 })
    await expect(result).resolves.toEqual({ team_set_id: 5 })
  })

  it("rejects with the error of the backend", async () => {
    const page = openPage(1)
    const result = page.generate({ name: "a" })
    await page.reject(0, { code: "timeout" })
    await expect(result).rejects.toEqual({ code: "timeout" })
  })

  it("rejects a second start while the first one is running", async () => {
    const page = openPage(1)
    const first = page.generate({ name: "a" })
    // no await in between: a double click
    const second = page.generate({ name: "b" })

    await expect(second).rejects.toThrow("Team generation is already running.")
    expect(page.mutationFn).toHaveBeenCalledTimes(1)
    await page.resolve(0, { team_set_id: 5 })
    await expect(first).resolves.toEqual({ team_set_id: 5 })
  })

  it("rejects a start from another page of the same course", async () => {
    const teamSets = openPage(1)
    const setup = openPage(1)
    const first = teamSets.generate({ name: "a" })

    await expect(setup.generate({ name: "b" })).rejects.toThrow(
      "Team generation is already running.",
    )
    expect(setup.mutationFn).not.toHaveBeenCalled()
    await teamSets.resolve(0, { team_set_id: 5 })
    await first
  })

  it("does not block other courses", async () => {
    const course1 = openPage(1)
    const course2 = openPage(2)
    const first = course1.generate({ name: "a" })
    const second = course2.generate({ name: "b" })

    await course1.resolve(0, { team_set_id: 5 })
    await course2.resolve(0, { team_set_id: 6 })
    await expect(first).resolves.toEqual({ team_set_id: 5 })
    await expect(second).resolves.toEqual({ team_set_id: 6 })
  })

  it("can start again after the generation finished", async () => {
    const page = openPage(1)
    const first = page.generate({ name: "a" })
    await page.reject(0, { code: "timeout" })
    await expect(first).rejects.toEqual({ code: "timeout" })

    const second = page.generate({ name: "b" })
    await page.resolve(1, { team_set_id: 6 })
    await expect(second).resolves.toEqual({ team_set_id: 6 })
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

describe("fetchTeamSet", () => {
  const originalFetch = global.fetch
  const answer = (status: number, body: unknown) => {
    global.fetch = jest.fn(async () =>
      new Response(JSON.stringify(body), { status }),
    ) as typeof fetch
  }

  afterEach(() => {
    global.fetch = originalFetch
  })

  it("returns the answer of the server", async () => {
    answer(200, teamSet)
    await expect(fetchTeamSet("courses/1/team-sets/2")).resolves.toEqual(
      teamSet,
    )
  })

  it("tells when the team set does not exist", async () => {
    answer(404, { detail: "Not found." })
    await expect(fetchTeamSet("courses/1/team-sets/2")).rejects.toBeInstanceOf(
      TeamSetNotFoundError,
    )
  })

  it("leaves other errors to parseTeamSet", async () => {
    answer(500, { detail: "Server error" })
    await expect(fetchTeamSet("courses/1/team-sets/2")).resolves.toEqual({
      detail: "Server error",
    })
  })

  it("sends the token", async () => {
    answer(200, teamSet)
    await fetchTeamSet("courses/1/team-sets/2", { Authorization: "Token abc" })
    const [url, options] = (global.fetch as jest.Mock).mock.calls[0] as [
      string,
      RequestInit,
    ]
    expect(url).toMatch(/\/api\/v1\/courses\/1\/team-sets\/2\/$/)
    expect(options.headers).toEqual({ Authorization: "Token abc" })
  })
})

describe("retryTeamSetQuery", () => {
  it("does not try again when the team set does not exist", () => {
    expect(retryTeamSetQuery(0, new TeamSetNotFoundError())).toBe(false)
  })

  it("tries other errors up to three times", () => {
    expect(retryTeamSetQuery(2, new TypeError("Failed to fetch"))).toBe(true)
    expect(retryTeamSetQuery(3, new TypeError("Failed to fetch"))).toBe(false)
  })
})
