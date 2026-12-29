import { describe, it, expect } from "@jest/globals"
import {
  buildGenerateTeamsRequest,
  computeTeamDistribution,
  CriterionFormValue,
  describeProjectTeams,
  describeTeamDistribution,
  formatBackendError,
  hasRelationships,
  isValid,
  NO_PROJECT_PREFERENCES_MESSAGE,
  NO_PROJECTS_MESSAGE,
  NO_RELATIONSHIPS_MESSAGE,
  projectPreferencesUnavailableReason,
  TeamFormationFormValues,
  validateTeamFormationSettings,
} from "../src/lib/team-formation"
import type { TeamGenerationOptions } from "../src/_temp_types/teamGeneration"

// like the test course of the backend command create_team_formation_test_course
const OPTIONS: TeamGenerationOptions = {
  num_students: 24,
  attributes: [
    {
      id: 1,
      name: "Programming experience",
      question: "",
      value_type: "Number",
      manage_type: "UserManaged",
      max_selections: 1,
      options: [
        { id: 11, label: "Beginner", value: "1", num_students: 9 },
        { id: 12, label: "Intermediate", value: "2", num_students: 9 },
        { id: 13, label: "Expert", value: "3", num_students: 6 },
      ],
    },
    {
      id: 2,
      name: "Time slot",
      question: "",
      value_type: "String",
      manage_type: "UserManaged",
      max_selections: 1,
      options: [
        { id: 21, label: "Monday morning", value: "MO_AM", num_students: 8 },
        { id: 22, label: "Wednesday afternoon", value: "WE_PM", num_students: 8 },
        { id: 23, label: "Friday morning", value: "FR_AM", num_students: 8 },
      ],
    },
    {
      id: 3,
      name: "Gender",
      question: "",
      value_type: "String",
      manage_type: "UserManaged",
      max_selections: 1,
      options: [
        { id: 31, label: "female", value: "f", num_students: 6 },
        { id: 32, label: "male", value: "m", num_students: 17 },
        { id: 33, label: "diverse", value: "d", num_students: 1 },
      ],
    },
  ],
}

const criterion = (
  type: CriterionFormValue["type"],
  attributeId: number | null,
  extra: Partial<CriterionFormValue> = {},
): CriterionFormValue => ({
  key: `${type}-${attributeId}-${Math.random()}`,
  type,
  attributeId,
  optionId: null,
  minCount: 2,
  friendBehaviour: "enforce",
  enemyBehaviour: "enforce",
  ...extra,
})

const values = (
  teamSize: TeamFormationFormValues["teamSize"],
  criteria: CriterionFormValue[],
): TeamFormationFormValues => ({ teamSize, criteria })

describe("computeTeamDistribution", () => {
  it("splits evenly", () => {
    expect(computeTeamDistribution(24, 4)).toEqual({
      totalTeams: 6,
      minTeamSize: 4,
      maxTeamSize: 4,
      groups: [{ size: 4, count: 6 }],
    })
  })

  it("makes some teams one student smaller", () => {
    const distribution = computeTeamDistribution(26, 4)
    expect(distribution).toEqual({
      totalTeams: 7,
      minTeamSize: 3,
      maxTeamSize: 4,
      groups: [
        { size: 4, count: 5 },
        { size: 3, count: 2 },
      ],
    })
    expect(describeTeamDistribution(distribution!)).toBe(
      "7 teams: 5 × 4 students, 2 × 3 students",
    )
  })

  it("makes a team larger if smaller teams are not possible", () => {
    // teams of 1 are not allowed, so 5 students in teams of 2 -> 3 + 2
    expect(computeTeamDistribution(5, 2)?.groups).toEqual([
      { size: 3, count: 1 },
      { size: 2, count: 1 },
    ])
  })

  it("returns null if the students cannot be split", () => {
    expect(computeTeamDistribution(7, 5)).toBeNull()
    expect(computeTeamDistribution(3, 4)).toBeNull()
    expect(computeTeamDistribution(10, 1)).toBeNull()
    expect(computeTeamDistribution(10, 2.5)).toBeNull()
  })

  it("every student gets a team", () => {
    for (let students = 2; students <= 60; students++) {
      for (let size = 2; size <= students; size++) {
        const distribution = computeTeamDistribution(students, size)
        if (!distribution) continue
        const total = distribution.groups.reduce(
          (sum, group) => sum + group.size * group.count,
          0,
        )
        expect(total).toBe(students)
        expect(distribution.maxTeamSize - distribution.minTeamSize).toBeLessThanOrEqual(1)
        expect(distribution.minTeamSize).toBeGreaterThanOrEqual(2)
      }
    }
  })
})

describe("validateTeamFormationSettings", () => {
  it("accepts valid settings", () => {
    const errors = validateTeamFormationSettings(
      values(4, [
        criterion("tokenism", 3, { optionId: 31 }),
        criterion("cluster", 2),
        criterion("distribute", 1),
      ]),
      OPTIONS,
    )
    expect(errors).toEqual({})
    expect(isValid(errors)).toBe(true)
  })

  it("rejects a missing, too small or too large team size", () => {
    const criteria = [criterion("distribute", 1)]
    expect(validateTeamFormationSettings(values("", criteria), OPTIONS).teamSize).toBeDefined()
    expect(validateTeamFormationSettings(values(1, criteria), OPTIONS).teamSize).toMatch(
      "at least 2",
    )
    expect(validateTeamFormationSettings(values(25, criteria), OPTIONS).teamSize).toMatch(
      "(24)",
    )
  })

  it("rejects a team size that does not fit the number of students", () => {
    const options = { ...OPTIONS, num_students: 7 }
    expect(
      validateTeamFormationSettings(values(5, [criterion("distribute", 1)]), options).teamSize,
    ).toMatch("cannot be split")
  })

  it("rejects a course without students", () => {
    const options = { ...OPTIONS, num_students: 0 }
    expect(
      validateTeamFormationSettings(values(4, [criterion("distribute", 1)]), options).teamSize,
    ).toMatch("no students")
  })

  it("tells how to get students into a course without students", () => {
    const options = { ...OPTIONS, num_students: 0 }
    expect(
      validateTeamFormationSettings(values(4, []), options).teamSize,
    ).toBe("This course has no students yet. Import students first.")
  })

  it("accepts no criteria (random teams)", () => {
    expect(validateTeamFormationSettings(values(4, []), OPTIONS)).toEqual({})
    // a course without attributes, e.g. a Moodle course
    const withoutAttributes = { ...OPTIONS, attributes: [] }
    expect(validateTeamFormationSettings(values(4, []), withoutAttributes)).toEqual({})
  })

  it("still checks the team size without criteria", () => {
    expect(validateTeamFormationSettings(values(1, []), OPTIONS).teamSize).toMatch(
      "at least 2",
    )
  })

  it("needs an attribute per criterion", () => {
    const errors = validateTeamFormationSettings(
      values(4, [criterion("distribute", 1), criterion("cluster", null)]),
      OPTIONS,
    )
    expect(errors.criteria).toEqual([undefined, { attributeId: "Select an attribute." }])
  })

  it("rejects distributing and clustering the same attribute", () => {
    const errors = validateTeamFormationSettings(
      values(4, [criterion("distribute", 2), criterion("cluster", 2)]),
      OPTIONS,
    )
    expect(errors.criteria).toEqual([
      undefined,
      { attributeId: "\"Time slot\" cannot be distributed and clustered at the same time." },
    ])
  })

  it("rejects the same criterion twice", () => {
    const errors = validateTeamFormationSettings(
      values(4, [criterion("distribute", 1), criterion("distribute", 1)]),
      OPTIONS,
    )
    expect(errors.criteria).toEqual([
      undefined,
      { attributeId: "This criterion is already in the list." },
    ])
  })

  it("checks the group of the tokenism protection", () => {
    const check = (extra: Partial<CriterionFormValue>, teamSize = 4) => {
      const errors = validateTeamFormationSettings(
        values(teamSize, [criterion("tokenism", 3, extra)]),
        OPTIONS,
      )
      expect(typeof errors.criteria).not.toBe("string")
      return Array.isArray(errors.criteria) ? errors.criteria[0] : undefined
    }
    expect(check({ optionId: null })).toEqual({ optionId: "Select the group to protect." })
    // only one student is "diverse": they would always be alone
    expect(check({ optionId: 33 })?.optionId).toMatch("Only 1 student belongs")
    expect(check({ optionId: 31, minCount: 1 })?.minCount).toBeDefined()
    // 24 students in teams of 4: the group cannot have 5 students in a team
    expect(check({ optionId: 31, minCount: 5 })?.minCount).toMatch("smallest team (4")
    expect(check({ optionId: 31, minCount: 3 })).toBeUndefined()
  })
})

describe("buildGenerateTeamsRequest", () => {
  it("passes team sizes and criteria in the order of priority", () => {
    const request = buildGenerateTeamsRequest(
      values(4, [
        criterion("cluster", 2),
        criterion("tokenism", 3, { optionId: 31, minCount: 2 }),
        criterion("distribute", 1),
      ]),
      26,
    )
    expect(request).toEqual({
      min_team_size: 3,
      max_team_size: 4,
      total_teams: 7,
      criteria: [
        { type: "cluster", attribute: 2 },
        { type: "tokenism", attribute: 3, option: 31, min_count: 2 },
        { type: "distribute", attribute: 1 },
      ],
    })
  })
})

describe("buildGenerateTeamsRequest without criteria", () => {
  it("uses the random algorithm and sends no criteria", () => {
    expect(buildGenerateTeamsRequest(values(4, []), 26)).toEqual({
      min_team_size: 3,
      max_team_size: 4,
      total_teams: 7,
      algorithm_type: "random",
    })
  })
})

// like the test course of the backend: 5 projects with 8 team places, 9 pairs
const WITH_PROJECTS_AND_RELATIONSHIPS: TeamGenerationOptions = {
  ...OPTIONS,
  project_preferences: {
    max_choices: 3,
    num_students: 24,
    num_team_slots: 8,
    projects: [
      { id: 101, name: "Web app", number_of_teams: 2, num_first_choices: 8 },
      { id: 102, name: "Data analysis", number_of_teams: 2, num_first_choices: 6 },
      { id: 103, name: "Mobile app", number_of_teams: 1, num_first_choices: 5 },
      { id: 104, name: "Game", number_of_teams: 1, num_first_choices: 3 },
      { id: 105, name: "Chatbot", number_of_teams: 2, num_first_choices: 2 },
    ],
  },
  relationships: { num_friends: 12, num_conflicts: 6, num_students: 18 },
}

const criteriaErrors = (
  teamSize: number,
  criteria: CriterionFormValue[],
  options: TeamGenerationOptions = WITH_PROJECTS_AND_RELATIONSHIPS,
) => {
  const errors = validateTeamFormationSettings(values(teamSize, criteria), options)
  return Array.isArray(errors.criteria) ? errors.criteria : undefined
}

describe("project preferences and friends & conflicts", () => {
  it("accepts them together with attribute criteria", () => {
    expect(
      criteriaErrors(4, [
        criterion("social", null, { friendBehaviour: "invert", enemyBehaviour: "ignore" }),
        criterion("project_preferences", null),
        criterion("distribute", 1),
      ]),
    ).toBeUndefined()
  })

  it("rejects them twice", () => {
    expect(criteriaErrors(4, [criterion("social", null), criterion("social", null)])).toEqual([
      undefined,
      { criterion: "This criterion is already in the list." },
    ])
  })

  it("explains when the course has no projects or no preferences", () => {
    expect(
      criteriaErrors(4, [criterion("project_preferences", null)], OPTIONS)?.[0]?.criterion,
    ).toBe(NO_PROJECTS_MESSAGE)
    const noPreferences = {
      ...WITH_PROJECTS_AND_RELATIONSHIPS,
      project_preferences: {
        ...WITH_PROJECTS_AND_RELATIONSHIPS.project_preferences!,
        num_students: 0,
      },
    }
    expect(
      criteriaErrors(4, [criterion("project_preferences", null)], noPreferences)?.[0]?.criterion,
    ).toBe(NO_PROJECT_PREFERENCES_MESSAGE)
    expect(projectPreferencesUnavailableReason(WITH_PROJECTS_AND_RELATIONSHIPS)).toBeUndefined()
  })

  it("explains when nobody named friends or conflicts", () => {
    const noRelationships = {
      ...WITH_PROJECTS_AND_RELATIONSHIPS,
      relationships: { num_friends: 0, num_conflicts: 0, num_students: 0 },
    }
    expect(hasRelationships(noRelationships)).toBe(false)
    expect(hasRelationships(OPTIONS)).toBe(false)
    expect(hasRelationships(WITH_PROJECTS_AND_RELATIONSHIPS)).toBe(true)
    expect(criteriaErrors(4, [criterion("social", null)], noRelationships)?.[0]?.criterion).toBe(
      NO_RELATIONSHIPS_MESSAGE,
    )
  })

  it("rejects more teams than project places", () => {
    // 24 students in teams of 2 -> 12 teams, but only 8 project places
    expect(criteriaErrors(2, [criterion("project_preferences", null)])?.[0]?.criterion).toMatch(
      "only 8 team places, but 12 teams",
    )
    // teams of 3 -> 8 teams: every place is used
    expect(criteriaErrors(3, [criterion("project_preferences", null)])).toBeUndefined()
  })

  it("describes which project places get a team", () => {
    const describe = (teamSize: number) =>
      describeProjectTeams(
        WITH_PROJECTS_AND_RELATIONSHIPS,
        computeTeamDistribution(24, teamSize),
      )
    expect(describe(4)).toMatch("6 teams for 8 project places")
    expect(describe(3)).toBe("Every project place gets a team.")
    expect(describeProjectTeams(OPTIONS, computeTeamDistribution(24, 4))).toBeUndefined()
  })

  it("sends them without an attribute, with the switches", () => {
    const request = buildGenerateTeamsRequest(
      values(4, [
        criterion("project_preferences", null),
        criterion("social", null, { friendBehaviour: "invert", enemyBehaviour: "ignore" }),
        criterion("distribute", 1),
      ]),
      24,
    )
    expect(request).toEqual({
      min_team_size: 4,
      max_team_size: 4,
      total_teams: 6,
      criteria: [
        { type: "project_preferences" },
        { type: "social", friend_behaviour: "invert", enemy_behaviour: "ignore" },
        { type: "distribute", attribute: 1 },
      ],
    })
  })
})

describe("formatBackendError", () => {
  it("reads the error of the team generation", () => {
    expect(formatBackendError({ error: "Invalid team generation input: x" })).toBe(
      "Invalid team generation input: x",
    )
  })

  it("reads nested serializer errors", () => {
    expect(
      formatBackendError({ criteria: [{}, { option: ["Select a value."] }] }),
    ).toBe("Select a value.")
  })

  it("returns undefined without a message", () => {
    expect(formatBackendError(new Error())).toBeUndefined()
    expect(formatBackendError(undefined)).toBeUndefined()
  })
})
