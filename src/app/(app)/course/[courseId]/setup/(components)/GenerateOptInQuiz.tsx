"use client"

import { useCreateOptInQuiz } from "@/hooks/use-create-opt-in-quiz"
import { useOnboardingProgress } from "@/hooks/use-onboarding-progress"
import { useMemo } from "react"

import { Link1Icon } from "@radix-ui/react-icons"

interface GenerateOptInQuizProps {
  disabled?: boolean;
  disabledReason?: string;
}

export const GenerateOptInQuiz = ({ disabled = false, disabledReason }: GenerateOptInQuizProps) => {
  const { data, refetch } = useOnboardingProgress()
  const { createOptInQuizAsync, isPending } = useCreateOptInQuiz()

  const hasCreatedOptInQuiz = useMemo(() => {
    return data?.has_created_opt_in_quiz
  }, [data])

  return (
    <div
      className={`
        flex px-6 p-4 items-center justify-between border rounded-lg transition border-gray-300
        ${disabled ? "opacity-50 cursor-not-allowed" : "hover:cursor-pointer hover:bg-gray-100"}
      `}
      title={disabled ? disabledReason : undefined}
      aria-disabled={disabled}
      onClick={async () => {
        if (disabled) return
        if (!isPending && !hasCreatedOptInQuiz) {
          await createOptInQuizAsync(undefined)
          await refetch()
        }
        if (hasCreatedOptInQuiz && data?.opt_in_quiz_link) {
          window.open(data.opt_in_quiz_link, "_blank")
        }
      }}
    >
      {hasCreatedOptInQuiz ? "View opt-in quiz" : "Generate opt-in quiz"}
      <div
        className={`
          flex-shrink-0 inline-flex items-center justify-center rounded-full w-[2rem] h-[2rem] text-white text-sm 
          ${hasCreatedOptInQuiz ? "bg-green-500" : "bg-black"}
          ${disabled ? "" : "hover:cursor-pointer"}
        `}
      >
        {hasCreatedOptInQuiz ? <Link1Icon className="w-5 fill-current" /> : "->"}
      </div>
    </div>
  )
}
