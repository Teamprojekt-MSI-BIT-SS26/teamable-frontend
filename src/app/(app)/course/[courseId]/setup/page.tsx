"use client"

import React from "react"
import Link from "next/link"
import PageView from "@/components/views/Page"
import { LoadErrorState } from "@/components/StateMessage"
import { buttonVariants } from "@/components/ui/button"
import { SetupStepDetailCard } from "@/app/(app)/course/[courseId]/setup/(components)/SetupStepDetailCard"
import { useSetupSteps } from "@/app/(app)/course/[courseId]/setup/(hooks)/useSetupSteps"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { CheckCircledIcon } from "@radix-ui/react-icons"
import { useAuthUser } from "@/app/(providers)/auth-user-provider"

const SetupPage = () => {
  const { steps, addedComponents, error, refetch, onboardingProgress } =
    useSetupSteps()
  const { courseId, courseName } = useCourse()
  const { authUser } = useAuthUser()
  const teamsAreReady = !!onboardingProgress?.has_team_set

  return (
    <PageView
      hero
      eyebrow={
        <>
          Welcome{authUser?.first_name ? `, ${authUser.first_name}` : ""}
          {courseName && <span className="text-white/75"> · {courseName}</span>}
        </>
      }
      title="Setup"
      description="Follow these steps to form teams for your course. Start with the step marked “Next step”."
      contentClassName="p-0 sm:p-0 lg:p-0 overflow-hidden"
    >
      {error ? (
        <LoadErrorState
          what="your setup progress"
          error={error}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          {teamsAreReady && (
            <div className="flex flex-col gap-3 border-b bg-accent/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 font-medium text-accent-foreground">
                <CheckCircledIcon aria-hidden className="h-5 w-5" />
                Your teams are ready.
              </p>
              <Link
                href={`/course/${courseId}/team-sets`}
                className={buttonVariants({ size: "sm" })}
              >
                View teams
              </Link>
            </div>
          )}
          <SetupStepDetailCard steps={steps} />
        </>
      )}
      {addedComponents}
    </PageView>
  )
}

export default SetupPage
