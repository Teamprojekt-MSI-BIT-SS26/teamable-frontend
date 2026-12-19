"use client"

import PageView from "@/components/views/Page"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { useParams } from "next/navigation"
import { useTeamSet } from "@/hooks/use-team-set"
import { useExportTeamSetLms } from "@/hooks/use-export-team-set-lms"
import { LoadErrorState, LoadingState } from "@/components/StateMessage"
import { buttonVariants } from "@/components/ui/button"
import Link from "next/link"
import { TeamSet } from "@/_temp_types/teamSet"
import { DataTable } from "@/components/ui/data-table"
import React, { useState } from "react"
import { Team } from "@/_temp_types/team"
import { columns } from "@/app/(app)/course/[courseId]/team-sets/[teamSetId]/columns"
import { MoodleTokenDialog } from "@/app/(app)/course/[courseId]/team-sets/[teamSetId]/(components)/MoodleTokenDialog"

export default function TeamSetDetailPage() {
  const { teamSetId } = useParams<{ teamSetId: `${number}` }>()
  const { courseId, lms } = useCourse()
  const { data: teamSet, isLoading, error, refetch } = useTeamSet({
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

  const teamSetsHref = `/course/${courseId}/team-sets`

  if (isLoading) {
    return (
      <PageView
        title="Team set"
        breadcrumbs={[{ title: "Teams", href: teamSetsHref }, { title: "Team set", href: "" }]}
      >
        <LoadingState label="Loading teams..." />
      </PageView>
    )
  }

  if (!teamSet) {
    return (
      <PageView
        title="Team set"
        breadcrumbs={[{ title: "Teams", href: teamSetsHref }, { title: "Team set", href: "" }]}
      >
        <LoadErrorState
          what="this team set"
          error={error}
          onRetry={() => void refetch()}
          actions={
            <Link href={teamSetsHref} className={buttonVariants({ variant: "outline" })}>
              Back to all teams
            </Link>
          }
        />
      </PageView>
    )
  }

  // shown as an extra row so that no student is left out of the overview
  const unassignedStudentTeam: Team = {
    id: 1,
    name: "Unassigned Students",
    slug: "unassigned-students",
    members: [...teamSet.unassigned_students],
  }

  return (
    <PageView
      title={teamSet.name}
      description={
        lms.features.exportTeams
          ? `Check the teams below. When you are happy with them, export them to ${lms.name}.`
          : "Check the teams below."
      }
      breadcrumbs={[
        { title: "Teams", href: teamSetsHref },
        {
          title: teamSet.name,
          href: `${teamSetsHref}/${teamSetId}`,
        },
      ]}
      // hidden for LMSs that don't support it, instead of a disabled button
      actions={
        lms.features.exportTeams
          ? [
            {
              onClick: exportThisTeamSet,
              content: `Export to ${lms.name}`,
              loading: isPending,
            },
          ]
          : undefined
      }
    >
      <DataTable<Team>
        columns={columns}
        isPaginated={false}
        data={[
          ...(teamSet.teams ?? []),
          ...(unassignedStudentTeam.members.length > 0 ? [unassignedStudentTeam] : []),
        ]}
        emptyState="This team set has no teams."
        searchBarOptions={{
          placeholder: "Search teams or students...",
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
