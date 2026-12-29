/**
 * Logic of the team formation settings form, without React, so it can be unit tested:
 * splitting the students into teams, validating the settings and building the request
 * for POST courses/{id}/generate_teams/.
 */
import type {
  GenerateTeamsRequest,
  RelationshipBehaviour,
  TeamFormationCriterionType,
  TeamGenerationOptions,
} from "../_temp_types/teamGeneration"

export const DEFAULT_TEAM_SIZE = 4
export const DEFAULT_TOKENISM_MIN_COUNT = 2
export const MIN_TEAM_SIZE = 2
export const DEFAULT_RELATIONSHIP_BEHAVIOUR: RelationshipBehaviour = "enforce"

/** criteria that refer to an attribute of the course */
export const ATTRIBUTE_CRITERION_TYPES: TeamFormationCriterionType[] = [
  "distribute",
  "cluster",
  "tokenism",
]

export const isAttributeCriterion = (type: TeamFormationCriterionType): boolean =>
  ATTRIBUTE_CRITERION_TYPES.includes(type)

export interface CriterionFormValue {
  /** stable id for React keys and drag & drop */
  key: string
  type: TeamFormationCriterionType
  /** only for distribute, cluster and tokenism */
  attributeId: number | null
  /** only for tokenism */
  optionId: number | null
  /** only for tokenism */
  minCount: number | ""
  /** only for social */
  friendBehaviour: RelationshipBehaviour
  /** only for social */
  enemyBehaviour: RelationshipBehaviour
}

export interface TeamFormationFormValues {
  teamSize: number | ""
  /** the order is the priority: the first criterion is the most important */
  criteria: CriterionFormValue[]
}

/** "criterion": an error of the whole criterion, e.g. missing data */
export type CriterionErrors = Partial<
  Record<"attributeId" | "optionId" | "minCount" | "criterion", string>
>

export interface TeamFormationErrors {
  teamSize?: string
  /** a string for the whole list, otherwise the errors per criterion */
  criteria?: string | (CriterionErrors | undefined)[]
}

export interface TeamDistribution {
  totalTeams: number
  minTeamSize: number
  maxTeamSize: number
  /** e.g. [{ size: 4, count: 5 }, { size: 3, count: 2 }] */
  groups: { size: number; count: number }[]
}

/**
 * Splits the students into teams of the size the teacher wants.
 *
 * If the students do not divide evenly, some teams get one student less
 * (e.g. 26 students, size 4 -> 5 teams of 4 and 2 teams of 3). If that is not possible,
 * some teams get one student more (e.g. 5 students, size 2 -> 1 team of 3, 1 team of 2).
 * Teams never differ by more than one student and never have fewer than 2 students.
 *
 * Returns null if the students cannot be split like that.
 */
export function computeTeamDistribution(
  numStudents: number,
  teamSize: number,
): TeamDistribution | null {
  if (
    !Number.isInteger(teamSize) ||
    !Number.isInteger(numStudents) ||
    teamSize < MIN_TEAM_SIZE ||
    numStudents < teamSize
  ) {
    return null
  }

  // some teams one student smaller
  const teams = Math.ceil(numStudents / teamSize)
  const missing = teams * teamSize - numStudents
  if (missing === 0) {
    return toDistribution([{ size: teamSize, count: teams }])
  }
  if (teamSize - 1 >= MIN_TEAM_SIZE && missing <= teams) {
    return toDistribution([
      { size: teamSize, count: teams - missing },
      { size: teamSize - 1, count: missing },
    ])
  }

  // some teams one student larger
  const fewerTeams = Math.floor(numStudents / teamSize)
  const extra = numStudents - fewerTeams * teamSize
  if (extra <= fewerTeams) {
    return toDistribution([
      { size: teamSize + 1, count: extra },
      { size: teamSize, count: fewerTeams - extra },
    ])
  }
  return null
}

function toDistribution(
  groups: { size: number; count: number }[],
): TeamDistribution {
  const nonEmpty = groups.filter((group) => group.count > 0)
  const sizes = nonEmpty.map((group) => group.size)
  return {
    totalTeams: nonEmpty.reduce((sum, group) => sum + group.count, 0),
    minTeamSize: Math.min(...sizes),
    maxTeamSize: Math.max(...sizes),
    groups: nonEmpty,
  }
}

/** e.g. "7 teams: 5 × 4 students, 2 × 3 students" */
export function describeTeamDistribution(distribution: TeamDistribution): string {
  const teams = `${distribution.totalTeams} ${distribution.totalTeams === 1 ? "team" : "teams"}`
  if (distribution.groups.length === 1) {
    return `${teams} of ${distribution.groups[0].size} students`
  }
  return `${teams}: ${distribution.groups
    .map((group) => `${group.count} × ${group.size} students`)
    .join(", ")}`
}

/**
 * Validates the settings. Returns an empty object if they are valid; otherwise the
 * errors in the shape of the form values (as Formik expects them).
 */
export function validateTeamFormationSettings(
  values: TeamFormationFormValues,
  options: TeamGenerationOptions,
): TeamFormationErrors {
  const errors: TeamFormationErrors = {}
  const numStudents = options.num_students

  let distribution: TeamDistribution | null = null
  if (numStudents === 0) {
    errors.teamSize = "This course has no students yet. Import students first."
  } else if (values.teamSize === "" || !Number.isInteger(values.teamSize)) {
    errors.teamSize = "Enter a team size (whole number)."
  } else if (values.teamSize < MIN_TEAM_SIZE) {
    errors.teamSize = `A team needs at least ${MIN_TEAM_SIZE} students.`
  } else if (values.teamSize > numStudents) {
    errors.teamSize = `The team size cannot be larger than the number of students (${numStudents}).`
  } else {
    distribution = computeTeamDistribution(numStudents, values.teamSize)
    if (!distribution) {
      errors.teamSize = `${numStudents} students cannot be split into teams of about ${values.teamSize} students.`
    }
  }

  // no criteria is fine: the teams are then formed randomly (see buildGenerateTeamsRequest)
  if (values.criteria.length === 0) {
    return errors
  }

  const attributesById = new Map(
    options.attributes.map((attribute) => [attribute.id, attribute]),
  )
  const seen = new Set<string>()
  const typesByAttribute = new Map<number, Set<TeamFormationCriterionType>>()

  const criteriaErrors = values.criteria.map((criterion) => {
    const criterionErrors: CriterionErrors = {}
    if (!isAttributeCriterion(criterion.type)) {
      if (seen.has(criterion.type)) {
        criterionErrors.criterion = "This criterion is already in the list."
      }
      seen.add(criterion.type)
      if (criterion.type === "project_preferences") {
        validateProjectPreferences(options, distribution, criterionErrors)
      } else if (criterion.type === "social" && !hasRelationships(options)) {
        criterionErrors.criterion = NO_RELATIONSHIPS_MESSAGE
      }
      return Object.keys(criterionErrors).length > 0 ? criterionErrors : undefined
    }

    const attribute =
      criterion.attributeId === null
        ? undefined
        : attributesById.get(criterion.attributeId)

    if (!attribute) {
      criterionErrors.attributeId = "Select an attribute."
      return criterionErrors
    }

    const duplicateKey = [
      criterion.type,
      attribute.id,
      criterion.type === "tokenism" ? criterion.optionId : "",
    ].join(":")
    if (seen.has(duplicateKey)) {
      criterionErrors.attributeId = "This criterion is already in the list."
    }
    seen.add(duplicateKey)

    const types = typesByAttribute.get(attribute.id) ?? new Set()
    types.add(criterion.type)
    typesByAttribute.set(attribute.id, types)
    if (
      !criterionErrors.attributeId &&
      (criterion.type === "distribute" || criterion.type === "cluster") &&
      types.has("distribute") &&
      types.has("cluster")
    ) {
      criterionErrors.attributeId = `"${attribute.name}" cannot be distributed and clustered at the same time.`
    }

    if (criterion.type === "tokenism") {
      validateTokenism(criterion, attribute, distribution, criterionErrors)
    }
    return Object.keys(criterionErrors).length > 0 ? criterionErrors : undefined
  })

  if (criteriaErrors.some((criterionErrors) => criterionErrors !== undefined)) {
    errors.criteria = criteriaErrors
  }
  return errors
}

function validateTokenism(
  criterion: CriterionFormValue,
  attribute: TeamGenerationOptions["attributes"][number],
  distribution: TeamDistribution | null,
  errors: CriterionErrors,
) {
  const minCount = criterion.minCount
  if (minCount === "" || !Number.isInteger(minCount) || minCount < 2) {
    errors.minCount = "Enter a whole number of at least 2."
  } else if (distribution && minCount > distribution.minTeamSize) {
    errors.minCount = `Cannot be larger than the smallest team (${distribution.minTeamSize} students).`
  }

  const option = attribute.options.find(
    (attributeOption) => attributeOption.id === criterion.optionId,
  )
  if (!option) {
    errors.optionId = "Select the group to protect."
  } else if (option.num_students === 0) {
    errors.optionId = "No student belongs to this group."
  } else if (typeof minCount === "number" && option.num_students < minCount) {
    errors.optionId = `Only ${option.num_students} ${option.num_students === 1 ? "student belongs" : "students belong"} to this group, so the protection cannot be met.`
  }
}

export const NO_PROJECTS_MESSAGE =
  "This course has no projects yet, so project preferences cannot be used."
export const NO_PROJECT_PREFERENCES_MESSAGE =
  "No student has chosen a project yet, so project preferences cannot be used."
export const NO_RELATIONSHIPS_MESSAGE =
  "No student has named friends or conflicts yet, so they cannot be used."

/** true if the course has projects and at least one student chose a project */
export function hasProjectPreferences(options: TeamGenerationOptions): boolean {
  return !!options.project_preferences && options.project_preferences.num_students > 0
}

/** true if at least one student named a friend or a conflict */
export function hasRelationships(options: TeamGenerationOptions): boolean {
  const relationships = options.relationships
  return !!relationships && relationships.num_friends + relationships.num_conflicts > 0
}

/** why project preferences cannot be used, or undefined if they can */
export function projectPreferencesUnavailableReason(
  options: TeamGenerationOptions,
): string | undefined {
  if (!options.project_preferences || options.project_preferences.projects.length === 0) {
    return NO_PROJECTS_MESSAGE
  }
  if (!hasProjectPreferences(options)) {
    return NO_PROJECT_PREFERENCES_MESSAGE
  }
  return undefined
}

function validateProjectPreferences(
  options: TeamGenerationOptions,
  distribution: TeamDistribution | null,
  errors: CriterionErrors,
) {
  const unavailable = projectPreferencesUnavailableReason(options)
  if (unavailable) {
    errors.criterion = unavailable
    return
  }
  const slots = options.project_preferences!.num_team_slots
  if (distribution && distribution.totalTeams > slots) {
    errors.criterion = `The projects offer only ${slots} team places, but ${distribution.totalTeams} teams are formed. Choose a larger team size.`
  }
}

/**
 * Note on the projects for the current team size, e.g. that the least wanted projects
 * get no team. Undefined if there is nothing to say.
 */
export function describeProjectTeams(
  options: TeamGenerationOptions,
  distribution: TeamDistribution | null,
): string | undefined {
  const projectPreferences = options.project_preferences
  if (!projectPreferences || !distribution) return undefined
  const slots = projectPreferences.num_team_slots
  if (distribution.totalTeams < slots) {
    return `${distribution.totalTeams} teams for ${slots} project places: the projects the students want least get no team.`
  }
  if (distribution.totalTeams === slots) {
    return "Every project place gets a team."
  }
  return undefined
}

export function isValid(errors: object): boolean {
  return Object.keys(errors).length === 0
}

/**
 * Builds the request for the backend from valid settings. The order of the criteria
 * is kept, it is the priority for the priority algorithm.
 *
 * Without criteria (e.g. a course without attributes, as Moodle courses so far) the
 * random algorithm is used: the backend rejects an empty list of criteria.
 */
export function buildGenerateTeamsRequest(
  values: TeamFormationFormValues,
  numStudents: number,
): GenerateTeamsRequest {
  const distribution = computeTeamDistribution(
    numStudents,
    Number(values.teamSize),
  )
  if (!distribution) {
    throw new Error("The team size does not fit the number of students.")
  }
  const teamSizes = {
    min_team_size: distribution.minTeamSize,
    max_team_size: distribution.maxTeamSize,
    total_teams: distribution.totalTeams,
  }
  if (values.criteria.length === 0) {
    return { ...teamSizes, algorithm_type: "random" }
  }
  return {
    ...teamSizes,
    criteria: values.criteria.map((criterion) => {
      switch (criterion.type) {
      case "tokenism":
        return {
          type: criterion.type,
          attribute: Number(criterion.attributeId),
          option: Number(criterion.optionId),
          min_count: Number(criterion.minCount),
        }
      case "social":
        return {
          type: criterion.type,
          friend_behaviour: criterion.friendBehaviour,
          enemy_behaviour: criterion.enemyBehaviour,
        }
      case "project_preferences":
        return { type: criterion.type }
      default:
        return { type: criterion.type, attribute: Number(criterion.attributeId) }
      }
    }),
  }
}

/**
 * Turns an error answer of the backend into a readable message:
 * {"error": "..."} of the team generation or the field errors of the serializer.
 */
export function formatBackendError(error: unknown): string | undefined {
  const messages: string[] = []
  const collect = (value: unknown) => {
    if (typeof value === "string") {
      messages.push(value)
    } else if (Array.isArray(value)) {
      value.forEach(collect)
    } else if (value && typeof value === "object") {
      Object.values(value).forEach(collect)
    }
  }
  if (error && typeof error === "object" && !(error instanceof Error)) {
    collect(error)
  }
  const unique = Array.from(new Set(messages))
  return unique.length > 0 ? unique.slice(0, 3).join(" ") : undefined
}
