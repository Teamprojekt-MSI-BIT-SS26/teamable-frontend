import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { useQuery } from "@tanstack/react-query"
import { TeamGenerationOptions } from "@/_temp_types/teamGeneration"

/**
 * Data for the team formation settings: number of students and the attributes
 * (with their values) that can be used as criteria.
 */
export const useTeamGenerationOptions = ({ enabled = true } = {}) => {
  const { courseId } = useCourse()
  return useQuery<unknown, unknown, TeamGenerationOptions>({
    queryKey: [`courses/${courseId}/team-generation-options`],
    enabled,
  })
}
