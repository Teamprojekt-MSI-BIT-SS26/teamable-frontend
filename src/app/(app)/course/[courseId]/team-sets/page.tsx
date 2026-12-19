"use client"

import PageView from "@/components/views/Page"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { useListTeamSets } from "@/hooks/use-list-team-sets"
import { DataTable } from "@/components/ui/data-table"
import React, { useState } from "react"
import { TeamSet } from "@/_temp_types/teamSet"
import { columns } from "@/app/(app)/course/[courseId]/team-sets/columns"
import { useRouter } from "next/navigation"
import { useGenerateTeams } from "@/hooks/use-generate-teams"
import { TeamFormationSettingsDialog } from "@/app/(app)/course/[courseId]/components/TeamFormationSettingsDialog"
import { LoadErrorState } from "@/components/StateMessage"

export default function TeamSetListPage() {
  const { courseId, lms } = useCourse()
  const { data, isPending: isLoading, error, refetch } = useListTeamSets()
  const router = useRouter()

  const { generateTeamsAsync, isPending } = useGenerateTeams()

  const rowAction = (row: Omit<TeamSet, "teams">) => {
    router.push(`/course/${courseId}/team-sets/${row.id}`)
  }

  const [teamFormationDialogOpen, setTeamFormationDialogOpen] =
    useState(false)

  return (
    <PageView
      title="Teams"
      description={`Each time you generate teams, the result is saved here as a team set. Open a team set to see its teams and export them to ${lms.name}.`}
      actions={[
        {
          onClick: async () => {
            setTeamFormationDialogOpen(true)
          },
          content: "Generate teams",
          loading: isPending,
        },
      ]}
    >
      {error ? (
        <LoadErrorState
          what="your team sets"
          error={error}
          onRetry={() => void refetch()}
        />
      ) : (
        <DataTable<Omit<TeamSet, "teams">>
          columns={columns}
          data={data ?? []}
          isPaginated={false}
          isLoading={isLoading}
          emptyState="No teams yet. Click “Generate teams” to form your first teams."
          searchBarOptions={{
            placeholder: "Search team sets...",
            searchColumn: "name",
          }}
          rowAction={rowAction}
        />
      )}
      <TeamFormationSettingsDialog
        open={teamFormationDialogOpen}
        setOpen={setTeamFormationDialogOpen}
        isPending={isPending}
        onSubmit={async (settings) => {
          await generateTeamsAsync(settings)
          void refetch()
        }}
      />
    </PageView>
  )
}
