import { useToast } from "@/hooks/use-toast"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { useMutation } from "@tanstack/react-query"
import { defaultMutationFn } from "@/app/(providers)/query-client-provider"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { GenerateTeamsRequest } from "@/_temp_types/teamGeneration"
import { formatBackendError } from "@/lib/team-formation"

interface GenerateTeamsResponse {
  team_set_id: number;
}

export const useGenerateTeams = () => {
  const { toast } = useToast()
  const { courseId } = useCourse()
  const router = useRouter()

  const mutation = useMutation<GenerateTeamsResponse, any, GenerateTeamsRequest>(
    {
      mutationFn: async (settings) => {
        return defaultMutationFn(
          `courses/${courseId}/generate_teams/`,
          settings,
          { allowEmptyResponse: true },
        )
      },
      onSuccess: ({ team_set_id }) => {
        toast({
          title: "Teams generated successfully",
          action: (
            <Button
              onClick={() =>
                router.push(`/course/${courseId}/team-sets/${team_set_id}`)
              }
              size="sm"
            >
              View
            </Button>
          ),
        })
      },
      onError: (error) => {
        // the backend explains invalid settings or a failing algorithm, show that
        const message = formatBackendError(error)
        toast({
          variant: "destructive",
          title: "Unable to generate teams",
          description:
            message ??
            "Please relaunch Teamable from your Canvas dashboard. If the issue persists, please contact support.",
        })
      },
    },
  )

  return {
    generateTeamsAsync: mutation.mutateAsync,
    ...mutation,
  }
}
