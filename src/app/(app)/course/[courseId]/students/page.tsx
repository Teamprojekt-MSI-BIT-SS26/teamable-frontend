"use client"

import PageView from "@/components/views/Page"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { useImportStudentGradebookData } from "@/hooks/use-import-student-gradebook-data"
import { useImportStudentsFromLms } from "@/hooks/use-import-students-from-lms"
import { StudentsProvider, useStudents } from "./(hooks)/useStudents"
import { StudentTable } from "./(table)/student-table"

export default function StudentsPage() {
  return (
    <StudentsProvider>
      <StudentsPageView />
    </StudentsProvider>
  )
}

const StudentsPageView = () => {
  const { refetch } = useStudents()
  const { lms } = useCourse()

  const {
    importStudentsAsync,
    isPending: importStudentsFromLmsPending,
  } = useImportStudentsFromLms()

  const {
    importGradebookDataAsync,
    isPending: importStudentGradebookDataPending,
  } = useImportStudentGradebookData()


  return (
    <PageView
      title="Students"
      description={`All students imported from your ${lms.name} course. Import again to update the list, for example after new students have joined.`}
      actions={[
        {
          content: "Import students",
          onClick: async () => {
            await importStudentsAsync()
            await refetch()
          },
          loading: importStudentsFromLmsPending,
        },
        // hidden for LMSs that don't support it, instead of a disabled button
        ...(lms.features.importGradebook
          ? [
            {
              content: "Import gradebook data",
              onClick: async () => {
                await importGradebookDataAsync()
                await refetch()
              },
              loading: importStudentGradebookDataPending,
            },
          ]
          : []),
      ]}
    >
      <StudentTable />
    </PageView>
  )
}
