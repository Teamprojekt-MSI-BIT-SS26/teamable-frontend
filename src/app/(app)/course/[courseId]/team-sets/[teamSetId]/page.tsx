"use client"

import PageView from "@/components/views/Page"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { useParams } from "next/navigation"
import { useTeamSet } from "@/hooks/use-team-set"
import { useExportTeamSetLms } from "@/hooks/use-export-team-set-lms"
import { getUnavailableHint } from "@/lib/lms"
import { getTeamsToDisplay, TeamSetNotFoundError } from "@/lib/team-generation"
import { Button, buttonVariants } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { DataTable } from "@/components/ui/data-table"
import React, { useState } from "react"
import Link from "next/link"
import { Team } from "@/_temp_types/team"
import { columns } from "@/app/(app)/course/[courseId]/team-sets/[teamSetId]/columns"
import { MoodleTokenDialog } from "@/app/(app)/course/[courseId]/team-sets/[teamSetId]/(components)/MoodleTokenDialog"

export default function TeamSetDetailPage() {
  const { teamSetId } = useParams<{ teamSetId: `${number}` }>()
  const { courseId, lms } = useCourse()
  const {
    data: teamSet,
    isLoading,
    isFetching,
    refetch,
    error,
  } = useTeamSet({
    teamSetId: Number(teamSetId),
  })
  const [tokenDialogOpen, setTokenDialogOpen] = useState(false)
  const [tokenReason, setTokenReason] = useState<string>()
  const { mutate: exportTeamSet, isPending } = useExportTeamSetLms({
    onTokenRequired: (code, message) => {
      // explain why only when a stored token stopped working
      setTokenReason(code === "moodle_token_invalid" ? message : undefined)
      setTokenDialogOpen(true)
    },
  })
  const exportThisTeamSet = () => exportTeamSet({ teamSet: Number(teamSetId) })

  if (!teamSet) {
    return (
      <PageView
        title="Team set"
        breadcrumbs={[
          { title: "Home", href: "/" },
          { title: "Team sets", href: `/course/${courseId}/team-sets/` },
        ]}
      >
        {isLoading ? (
          <div role="status">
            <Text element="p">Loading teams...</Text>
          </div>
        ) : error instanceof TeamSetNotFoundError ? (
          <div role="alert" className="flex flex-col items-start gap-4">
            <Text element="p">This team set does not exist.</Text>
            <Link
              href={`/course/${courseId}/team-sets/`}
              className={buttonVariants({ size: "sm" })}
            >
              Back to team sets
            </Link>
          </div>
        ) : (
          <div role="alert" className="flex flex-col items-start gap-4">
            <Text element="p">
              The teams could not be loaded. Try again or relaunch Teamable
              from {lms.name}.
            </Text>
            <Button
              size="sm"
              loading={isFetching}
              onClick={() => void refetch()}
            >
              Try again
            </Button>
          </div>
        )}
      </PageView>
    )
  }

  return (
    <PageView
      title={teamSet.name}
      breadcrumbs={[
        { title: "Home", href: "/" },
        { title: "Team sets", href: `/course/${courseId}/team-sets/` },
        {
          title: teamSet.name,
          href: `/course/${courseId}/team-sets/${teamSetId}`,
        },
      ]}
      actions={[
        {
          onClick: exportThisTeamSet,
          content: `Export to ${lms.name}`,
          loading: isPending,
          disabled: !lms.features.exportTeams,
          disabledReason: getUnavailableHint(lms),
        },
      ]}
    >
      <DataTable<Team>
        columns={columns}
        isPaginated={false}
        data={getTeamsToDisplay(teamSet)}
        searchBarOptions={{
          placeholder: "Search for a team or student",
          searchColumn: "name",
        }}
      />
      <MoodleTokenDialog
        open={tokenDialogOpen}
        setOpen={setTokenDialogOpen}
        reason={tokenReason}
        onSaved={exportThisTeamSet}
      />
    </PageView>
  )
}
