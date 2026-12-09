import { useMutation } from "@tanstack/react-query"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { defaultMutationFn } from "@/app/(providers)/query-client-provider"

interface SaveMoodleTokenArgs {
  token: string;
}

export const useSaveMoodleToken = () => {
  const { courseId } = useCourse()
  return useMutation<void, any, SaveMoodleTokenArgs>({
    mutationFn: async ({ token }) => {
      // the token is only sent in the request body, never in the URL
      return defaultMutationFn(
        `courses/${courseId}/moodle-token/`,
        { token },
        { allowEmptyResponse: true },
      )
    },
  })
}
