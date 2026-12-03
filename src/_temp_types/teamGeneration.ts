/**
 * Types of the team formation settings (POST courses/{id}/generate_teams/) and of the
 * data the settings form needs (GET courses/{id}/team-generation-options/).
 */

/**
 * - distribute: mix the values of the attribute across the teams (heterogeneous teams)
 * - cluster: students with the same value end up in the same team (homogeneous teams)
 * - tokenism: no student of a group (attribute value) is alone in a team
 */
export type TeamFormationCriterionType = "distribute" | "cluster" | "tokenism"

export interface TeamGenerationAttributeOption {
  id: number
  label: string
  value: string
  /** number of students of the course with this value */
  num_students: number
}

export interface TeamGenerationAttribute {
  id: number
  name: string
  question: string
  value_type: "String" | "Number"
  manage_type: "UserManaged" | "Grade"
  max_selections: number
  options: TeamGenerationAttributeOption[]
}

export interface TeamGenerationOptions {
  num_students: number
  attributes: TeamGenerationAttribute[]
}

export interface TeamFormationCriterionRequest {
  type: TeamFormationCriterionType
  attribute: number
  /** only for tokenism: the value (option) of the group to protect */
  option?: number
  /** only for tokenism: a team has none or at least min_count students of the group */
  min_count?: number
}

/**
 * Body of POST courses/{id}/generate_teams/ sent by the settings form: either criteria
 * for the priority algorithm, or random teams if the teacher chose no criteria.
 */
export type GenerateTeamsRequest = {
  min_team_size: number
  max_team_size: number
  total_teams: number
} & (
  | {
    /** most important criterion first */
    criteria: TeamFormationCriterionRequest[]
  }
  | {
    /** no criteria chosen: the students are put into teams randomly */
    algorithm_type: "random"
  }
)
