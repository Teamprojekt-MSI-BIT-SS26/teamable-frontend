"use client"

import PageView from "@/components/views/Page"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { getUnavailableHint } from "@/lib/lms"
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
      breadcrumbs={[
        { title: "Home", href: "/" },
        { title: "Students", href: "/students" },
      ]}
      actions={[
        {
          content: "Import students",
          onClick: async () => {
            await importStudentsAsync()
            await refetch()
          },
          loading: importStudentsFromLmsPending,
        },
        {
          content: "Import gradebook data",
          onClick: async () => {
            await importGradebookDataAsync()
            await refetch()
          },
          loading: importStudentGradebookDataPending,
          disabled: !lms.features.importGradebook,
          disabledReason: getUnavailableHint(lms),
        },
      ]}
    >
      <StudentTable />
    </PageView>
  )
}
