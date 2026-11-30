import { useToast } from "@/hooks/use-toast"
import { useMutation } from "@tanstack/react-query"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { getRelaunchHint } from "@/lib/lms"
import { defaultMutationFn } from "@/app/(providers)/query-client-provider"

interface ExportTeamSetLmsArgs {
  teamSet: number;
}

export const useExportTeamSetLms = () => {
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
    onError: () => {
      toast({
        variant: "destructive",
        title: `Unable to export team set to ${lms.name}`,
        description:
          getRelaunchHint(lms),
      })
    },
  })

  return {
    exportTeamSetAsync: mutation.mutateAsync,
    ...mutation,
  }
}
