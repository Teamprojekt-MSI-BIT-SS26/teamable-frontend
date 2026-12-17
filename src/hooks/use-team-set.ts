import { useQuery } from "@tanstack/react-query"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { TeamSet } from "@/_temp_types/teamSet"
import {
  fetchTeamSet,
  parseTeamSet,
  retryTeamSetQuery,
} from "@/lib/team-generation"
import { getTokenAuthHeader } from "../../utils/auth"

export const useTeamSet = ({ teamSetId }: { teamSetId: number }) => {
  const { courseId } = useCourse()
  const path = `courses/${courseId}/team-sets/${teamSetId}`
  return useQuery<unknown, unknown, TeamSet>({
    queryKey: [path],
    queryFn: () => fetchTeamSet(path, getTokenAuthHeader()),
    enabled: Boolean(teamSetId),
    // a missing team set fails at once, other errors are tried again
    retry: retryTeamSetQuery,
    // error responses other than 404 still arrive as data
    select: parseTeamSet,
  })
}
