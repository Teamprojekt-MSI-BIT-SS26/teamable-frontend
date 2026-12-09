"use client"

import PageView from "@/components/views/Page"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { useParams } from "next/navigation"
import { useTeamSet } from "@/hooks/use-team-set"
import { useExportTeamSetLms } from "@/hooks/use-export-team-set-lms"
import { getUnavailableHint } from "@/lib/lms"
import { TeamSet } from "@/_temp_types/teamSet"
import { DataTable } from "@/components/ui/data-table"
import React, { useState } from "react"
import { Team } from "@/_temp_types/team"
import { columns } from "@/app/(app)/course/[courseId]/team-sets/[teamSetId]/columns"
import { MoodleTokenDialog } from "@/app/(app)/course/[courseId]/team-sets/[teamSetId]/(components)/MoodleTokenDialog"

export default function TeamSetDetailPage() {
  const { teamSetId } = useParams<{ teamSetId: `${number}` }>()
  const { courseId, lms } = useCourse()
  const { data: teamSet, isLoading } = useTeamSet({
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

  if (!teamSetId || isLoading || !teamSet) return null

  // todo: do this better
  const unassignedStudentTeam: Team = {
    id: 1,
    name: "Unassigned Students",
    slug: "unassigned-students",
    members: [...teamSet.unassigned_students],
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
        data={teamSet.teams ? [...teamSet.teams, unassignedStudentTeam] : []}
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
