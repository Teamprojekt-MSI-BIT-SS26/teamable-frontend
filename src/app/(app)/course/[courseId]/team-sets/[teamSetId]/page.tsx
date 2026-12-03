"use client"

import PageView from "@/components/views/Page"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { useParams } from "next/navigation"
import { useTeamSet } from "@/hooks/use-team-set"
import { useExportTeamSetLms } from "@/hooks/use-export-team-set-lms"
import { getUnavailableHint } from "@/lib/lms"
import { getTeamsToDisplay } from "@/lib/team-generation"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { DataTable } from "@/components/ui/data-table"
import React from "react"
import { Team } from "@/_temp_types/team"
import { columns } from "@/app/(app)/course/[courseId]/team-sets/[teamSetId]/columns"

export default function TeamSetDetailPage() {
  const { teamSetId } = useParams<{ teamSetId: `${number}` }>()
  const { courseId, lms } = useCourse()
  const {
    data: teamSet,
    isLoading,
    isFetching,
    refetch,
  } = useTeamSet({
    teamSetId: Number(teamSetId),
  })
  const { exportTeamSetAsync, isPending } = useExportTeamSetLms()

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
          onClick: () => exportTeamSetAsync({ teamSet: Number(teamSetId) }),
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
    </PageView>
  )
}
