import { useToast } from "@/hooks/use-toast"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import {
  useIsMutating,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { defaultMutationFn } from "@/app/(providers)/query-client-provider"
import { ToastAction } from "@/components/ui/toast"
import { useRouter } from "next/navigation"
import { GenerateTeamsRequest } from "@/_temp_types/teamGeneration"
import {
  GenerateTeamsResponse,
  getTeamGenerationErrorMessage,
  getTeamGenerationSuccessMessage,
  startTeamGeneration,
} from "@/lib/team-generation"

// The last toast of a team generation in this tab. A new generation closes it: the
// result is outdated then, and while the settings dialog is open, it blocks clicks
// outside, so the toast could neither be closed nor opened with "View"
let lastToast: { dismiss: () => void } | undefined

export const useGenerateTeams = () => {
  const { toast } = useToast()
  const { courseId, lms } = useCourse()
  const router = useRouter()
  const queryClient = useQueryClient()

  // shared by all pages of this tab, so that leaving the page does not unlock the button
  const mutationKey = ["generate-teams", courseId]
  const isPending = useIsMutating({ mutationKey }) > 0

  const mutation = useMutation<GenerateTeamsResponse, unknown, GenerateTeamsRequest>(
    {
      mutationKey,
      // fail when offline instead of waiting for the connection
      networkMode: "always",
      mutationFn: (settings) =>
        defaultMutationFn(`courses/${courseId}/generate_teams/`, settings),
      onMutate: () => {
        lastToast?.dismiss()
        lastToast = undefined
      },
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
        lastToast = toast({
          title: getTeamGenerationSuccessMessage(num_teams),
          // stays until it is closed: whoever left the page during the generation
          // must not miss it
          duration: Infinity,
          // closes the toast on click. altText is read by screen readers instead
          action: (
            <ToastAction
              altText="Open the new team set from the list of team sets."
              onClick={() =>
                router.push(`/course/${courseId}/team-sets/${team_set_id}`)
              }
            >
              View
            </ToastAction>
          ),
        })
      },
      onError: (error) => {
        lastToast = toast({
          variant: "destructive",
          title: "Unable to generate teams",
          description: getTeamGenerationErrorMessage(error, lms),
          // stays as well: the dialog may have been closed during the generation
          duration: Infinity,
        })
      },
    },
  )

  /**
   * Resolves with the response, rejects on an error (the toast is shown here) and when
   * a team generation of this course is already running. Stays pending if the page
   * that started it is left before the end.
   */
  const generateTeamsAsync = (settings: GenerateTeamsRequest) =>
    startTeamGeneration<GenerateTeamsResponse, GenerateTeamsRequest>(
      // isPending is only updated with the next render, too late for a double click
      () => queryClient.isMutating({ mutationKey }) > 0,
      mutation.mutate,
      settings,
    )

  return { generateTeamsAsync, isPending }
}
