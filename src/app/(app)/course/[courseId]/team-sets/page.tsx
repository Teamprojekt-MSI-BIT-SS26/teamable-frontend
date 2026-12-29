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

export default function TeamSetListPage() {
  const { courseId } = useCourse()
  const { data } = useListTeamSets()
  const router = useRouter()

  const { generateTeamsAsync, isPending } = useGenerateTeams()

  const rowAction = (row: Omit<TeamSet, "teams">) => {
    router.push(`/course/${courseId}/team-sets/${row.id}`)
  }

  const [teamFormationDialogOpen, setTeamFormationDialogOpen] =
    useState(false)

  return (
    <PageView
      title={"Team sets"}
      breadcrumbs={[
        { title: "Home", href: "/" },
        { title: "Team sets", href: `/course/${courseId}/team-sets/` },
      ]}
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
      <DataTable<Omit<TeamSet, "teams">>
        columns={columns}
        data={data ?? []}
        isPaginated={false}
        searchBarOptions={{
          placeholder: "Search for a team set",
          searchColumn: "name",
        }}
        rowAction={rowAction}
      />
      <TeamFormationSettingsDialog
        open={teamFormationDialogOpen}
        setOpen={setTeamFormationDialogOpen}
        isPending={isPending}
        onSubmit={async (settings, dialog) => {
          // the lists are reloaded by useGenerateTeams
          const { team_set_id } = await generateTeamsAsync(settings)
          // closed during the generation: only the toast links to the new team set
          if (!dialog.isOpen()) return
          setTeamFormationDialogOpen(false)
          router.push(`/course/${courseId}/team-sets/${team_set_id}`)
        }}
      />
    </PageView>
  )
}
