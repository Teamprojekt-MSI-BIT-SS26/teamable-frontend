import { useToast } from "@/hooks/use-toast"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import {
  GenerateTeamsParams,
  GenerateTeamsResponse,
  getTeamGenerationErrorMessage,
  getTeamGenerationSuccessMessage,
} from "@/lib/team-generation"
import {
  useIsMutating,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { defaultMutationFn } from "@/app/(providers)/query-client-provider"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"

interface GenerateTeamsOptions {
  /** Not called if the page that started the team generation has been left. */
  onSuccess?: (response: GenerateTeamsResponse) => void;
}

export const useGenerateTeams = () => {
  const { toast } = useToast()
  const { courseId, lms } = useCourse()
  const router = useRouter()
  const queryClient = useQueryClient()

  // shared by all pages of this tab, so that leaving the page does not unlock the button
  const mutationKey = ["generate-teams", courseId]
  const isGenerating = useIsMutating({ mutationKey }) > 0

  const { mutate } = useMutation<
    GenerateTeamsResponse,
    unknown,
    GenerateTeamsParams
  >({
    mutationKey,
    // fail when offline instead of waiting for the connection
    networkMode: "always",
    mutationFn: (params) =>
      defaultMutationFn(`courses/${courseId}/generate_teams/`, params),
    // also after an error: if the connection was lost, the teams may have been saved
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: [`courses/${courseId}/get_team_sets`],
      })
      void queryClient.invalidateQueries({
        queryKey: [`courses/${courseId}/get_onboarding_progress`],
      })
    },
    onSuccess: ({ team_set_id, num_teams }) => {
      toast({
        title: getTeamGenerationSuccessMessage(num_teams),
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
      toast({
        variant: "destructive",
        title: "Unable to generate teams",
        description: getTeamGenerationErrorMessage(error, lms),
      })
    },
  })

  const generateTeams = (
    params: GenerateTeamsParams,
    options?: GenerateTeamsOptions,
  ) => {
    // isGenerating is only updated with the next render, too late for a double click
    if (queryClient.isMutating({ mutationKey }) > 0) return
    mutate(params, { onSuccess: options?.onSuccess })
  }

  return { generateTeams, isGenerating }
}
