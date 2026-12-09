import { useToast } from "@/hooks/use-toast"
import { useMutation } from "@tanstack/react-query"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { getRelaunchHint } from "@/lib/lms"
import { defaultMutationFn } from "@/app/(providers)/query-client-provider"

interface ExportTeamSetLmsArgs {
  teamSet: number;
}

// error codes of the backend when the Moodle token has to be (re-)entered
const MOODLE_TOKEN_ERRORS = ["moodle_token_missing", "moodle_token_invalid"]

export const useExportTeamSetLms = ({
  onTokenRequired,
}: {
  onTokenRequired?: (code: string, message: string) => void;
} = {}) => {
  const { toast } = useToast()
  const { courseId, lms } = useCourse()
  const mutation = useMutation<void, any, ExportTeamSetLmsArgs>({
    mutationFn: async ({ teamSet }: ExportTeamSetLmsArgs) => {
      return defaultMutationFn(
        `courses/${courseId}/export_team_to_lms/`,
        { team_set: teamSet },
        { allowEmptyResponse: true },
      )
    },
    onSuccess: () => {
      toast({
        title: `Exported team set to ${lms.name}`,
      })
    },
    onError: (error) => {
      if (onTokenRequired && MOODLE_TOKEN_ERRORS.includes(error?.code)) {
        onTokenRequired(error.code, error.error)
        return
      }
      toast({
        variant: "destructive",
        title: `Unable to export team set to ${lms.name}`,
        description:
          typeof error?.error === "string" ? error.error : getRelaunchHint(lms),
      })
    },
  })

  return {
    exportTeamSetAsync: mutation.mutateAsync,
    ...mutation,
  }
}
