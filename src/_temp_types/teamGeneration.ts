/**
 * Types of the team formation settings (POST courses/{id}/generate_teams/) and of the
 * data the settings form needs (GET courses/{id}/team-generation-options/).
 */

/**
 * - distribute: mix the values of the attribute across the teams (heterogeneous teams)
 * - cluster: students with the same value end up in the same team (homogeneous teams)
 * - tokenism: no student of a group (attribute value) is alone in a team
 * - project_preferences: students get a project they chose (no attribute)
 * - social: friends and conflicts the students named are taken into account (no attribute)
 */
export type TeamFormationCriterionType =
  | "distribute"
  | "cluster"
  | "tokenism"
  | "project_preferences"
  | "social"

/**
 * How the algorithm treats friends or conflicts:
 * enforce = as named, invert = the opposite, ignore = not at all
 */
export type RelationshipBehaviour = "enforce" | "invert" | "ignore"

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

export interface TeamGenerationProject {
  id: number
  name: string
  /** how many teams can work on the project */
  number_of_teams: number
  /** how many students chose the project as their first choice */
  num_first_choices: number
}

export interface TeamGenerationProjectPreferences {
  /** how many projects a student can rank */
  max_choices: number
  /** number of students who chose at least one project */
  num_students: number
  /** how many teams can get a project in total */
  num_team_slots: number
  projects: TeamGenerationProject[]
}

export interface TeamGenerationRelationships {
  /** number of friends named (a mutual friendship counts twice) */
  num_friends: number
  /** number of conflicts named (a mutual conflict counts twice) */
  num_conflicts: number
  /** number of students who named at least one friend or conflict */
  num_students: number
}

export interface TeamGenerationOptions {
  num_students: number
  attributes: TeamGenerationAttribute[]
  /** null: the course has no projects */
  project_preferences?: TeamGenerationProjectPreferences | null
  relationships?: TeamGenerationRelationships
}

export interface TeamFormationCriterionRequest {
  type: TeamFormationCriterionType
  /** for distribute, cluster and tokenism */
  attribute?: number
  /** only for tokenism: the value (option) of the group to protect */
  option?: number
  /** only for tokenism: a team has none or at least min_count students of the group */
  min_count?: number
  /** only for social */
  friend_behaviour?: RelationshipBehaviour
  /** only for social */
  enemy_behaviour?: RelationshipBehaviour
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
