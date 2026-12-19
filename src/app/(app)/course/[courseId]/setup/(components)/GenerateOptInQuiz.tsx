"use client"

import { useCreateOptInQuiz } from "@/hooks/use-create-opt-in-quiz"
import { useOnboardingProgress } from "@/hooks/use-onboarding-progress"
import { useMemo } from "react"

import { ArrowRightIcon, Link1Icon } from "@radix-ui/react-icons"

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
    <button
      type="button"
      disabled={disabled || isPending}
      className={`text-left
        flex px-6 p-4 items-center justify-between border rounded-lg transition font-medium
        ${disabled ? "opacity-50 cursor-not-allowed" : "hover:cursor-pointer hover:bg-accent"}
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
      {hasCreatedOptInQuiz ? "View opt-in quiz" : "Create opt-in quiz"}
      <span
        className={`
          flex-shrink-0 inline-flex items-center justify-center rounded-full w-[2rem] h-[2rem] text-primary-foreground text-sm
          bg-primary
          ${disabled ? "" : "hover:cursor-pointer"}
        `}
      >
        {hasCreatedOptInQuiz ? <Link1Icon className="w-5 fill-current" /> : <ArrowRightIcon className="w-4" />}
      </span>
    </button>
  )
}
