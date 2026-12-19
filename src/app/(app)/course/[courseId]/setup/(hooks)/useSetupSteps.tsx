import { OnboardingProgress } from "@/_temp_types/onboarding"
import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { TeamFormationSettingsDialog } from "@/app/(app)/course/[courseId]/components/TeamFormationSettingsDialog"
import { GenerateOptInQuiz } from "@/app/(app)/course/[courseId]/setup/(components)/GenerateOptInQuiz"
import { StepDefinition } from "@/app/(app)/course/[courseId]/setup/(components)/SetupStepDetailCard"
import { useGenerateTeams } from "@/hooks/use-generate-teams"
import { useImportStudentGradebookData } from "@/hooks/use-import-student-gradebook-data"
import { useImportStudentsFromLms } from "@/hooks/use-import-students-from-lms"
import { useOnboardingProgress } from "@/hooks/use-onboarding-progress"
import { Action, NonEmptyArray } from "@/types"
import { ReactNode, useState } from "react"

interface UseSetupStepsReturnType {
  steps: NonEmptyArray<StepDefinition>;
  isLoading: boolean;
  error: unknown;
  refetch: () => void;
  onboardingProgress?: OnboardingProgress;
  addedComponents: ReactNode;
}

export const useSetupSteps = (): UseSetupStepsReturnType => {
  const { data, isLoading, error, refetch } = useOnboardingProgress()
  const { lms } = useCourse()

  const {
    importStudentsAsync,
    isPending: importStudentsFromLmsPending,
  } = useImportStudentsFromLms()
  const {
    importGradebookDataAsync,
    isPending: importStudentGradebookDataPending,
  } = useImportStudentGradebookData()
  const { generateTeamsAsync, isPending: generateTeamsPending } =
    useGenerateTeams()

  const [teamFormationDialogOpen, setTeamFormationDialogOpen] =
    useState(false)

  if (!data || isLoading) {
    return {
      steps: ORDERED_STEPS.map(
        (step) => BASE_STEPS[step],
      ) as NonEmptyArray<StepDefinition>,
      isLoading,
      error,
      refetch,
      onboardingProgress: data,
      addedComponents: null,
    }
  }

  const actions: Partial<Record<StepKey, Action>> = {
    IMPORT_STUDENTS: {
      content: "Import students",
      onClick: async () => {
        await importStudentsAsync()
        await refetch()
      },
      loading: importStudentsFromLmsPending,
    },
    // without gradebook import there is nothing to do in this step, so no button
    ...(lms.features.importGradebook && {
      STUDENT_DATA: {
        content: "Import gradebook data",
        onClick: async () => {
          await importGradebookDataAsync()
          await refetch()
        },
        loading: importStudentGradebookDataPending,
      },
    }),
    GENERATE_TEAMS: {
      content: "Generate teams",
      onClick: async () => {
        setTeamFormationDialogOpen(true)
      },
      loading: generateTeamsPending,
    },
  }

  const currentStep = getCurrentStep(data, lms.features.importGradebook)
  const steps = ORDERED_STEPS.map((step) => {
    return {
      ...(BASE_STEPS[step] as StepDefinition),
      current: currentStep === step,
      completed: STEP_COMPLETED[step](data),
      action: actions[step],
    }
  })

  const addedComponents = (
    <TeamFormationSettingsDialog
      open={teamFormationDialogOpen}
      setOpen={setTeamFormationDialogOpen}
      isPending={generateTeamsPending}
      onSubmit={async (settings) => {
        await generateTeamsAsync(settings)
        void refetch()
      }}
    />
  )

  return {
    steps: steps as NonEmptyArray<StepDefinition>,
    isLoading,
    error,
    refetch,
    onboardingProgress: data,
    addedComponents,
  }
}

function getCurrentStep(
  data: OnboardingProgress,
  canImportGradebook: boolean,
): StepKey | null {
  if (data.has_team_set) return null
  if (!data.has_students) return STEP.IMPORT_STUDENTS
  // the student data step is optional: skip it if it can't be done in this LMS
  if (!data.has_attribute_responses && canImportGradebook)
    return STEP.STUDENT_DATA
  return STEP.GENERATE_TEAMS
}

const STEP_COMPLETED: Record<StepKey, (data: OnboardingProgress) => boolean> = {
  IMPORT_STUDENTS: (data) => data.has_students,
  STUDENT_DATA: (data) => data.has_attribute_responses,
  GENERATE_TEAMS: (data) => data.has_team_set,
}

// "Define student profile" and "Project setup" are hidden until they are built
const STEP = {
  IMPORT_STUDENTS: "IMPORT_STUDENTS",
  STUDENT_DATA: "STUDENT_DATA",
  GENERATE_TEAMS: "GENERATE_TEAMS",
} as const

const ORDERED_STEPS: StepKey[] = [
  STEP.IMPORT_STUDENTS,
  STEP.STUDENT_DATA,
  STEP.GENERATE_TEAMS,
]

type StepKey = (typeof STEP)[keyof typeof STEP];

const ImportStudentsComponent = () => {
  const { data, isLoading } = useOnboardingProgress()
  const { lms } = useCourse()
  return (
    <div className="flex flex-col gap-4 max-w-[55ch]">
      <p className="leading-relaxed">
        Import all students of your {lms.name} course into Teamable. You can
        import again at any time, for example when new students join the
        course.
      </p>
      {lms.features.optInQuiz && (
        <>
          <p className="leading-relaxed">
            Optional: if students should agree before they are imported, create
            an opt-in quiz in {lms.name}. Only students who answer
            &ldquo;yes&rdquo; will be imported.
          </p>
          {!isLoading && !data?.has_students && <GenerateOptInQuiz />}
        </>
      )}
    </div>
  )
}

const StudentDataComponent = () => {
  const { lms } = useCourse()
  return (
    <div className="flex flex-col gap-4 max-w-[55ch]">
      <p className="leading-relaxed">
        Optional: add information about your students that Teamable can use
        as criteria when forming teams.
      </p>
      {lms.features.importGradebook ? (
        <p className="leading-relaxed">
          Import the grades of each student from the {lms.name} gradebook.
          Teamable turns them into values that show how each student performs
          relative to the others.
        </p>
      ) : (
        <p className="leading-relaxed rounded-md bg-muted p-4">
          Importing grades is not yet available for {lms.name} courses. You
          can skip this step and go straight to <strong>Generate teams</strong>.
        </p>
      )}
    </div>
  )
}

const BASE_STEPS: Record<StepKey, StepDefinition> = {
  [STEP.IMPORT_STUDENTS]: {
    title: "Import students",
    description: <ImportStudentsComponent />,
    current: false,
    completed: false,
    enabled: true,
  },
  [STEP.STUDENT_DATA]: {
    title: "Add student data (optional)",
    description: <StudentDataComponent />,
    current: false,
    completed: false,
    enabled: true,
  },
  [STEP.GENERATE_TEAMS]: {
    title: "Generate teams",
    description: (
      <div className="flex flex-col gap-4 max-w-[55ch]">
        <p className="leading-relaxed">
          Choose the team size and, if you like, criteria for the teams, for
          example mixing or grouping students by an attribute. Teamable then
          forms the teams automatically.
        </p>
        <p className="leading-relaxed">
          Without criteria, students are assigned to teams randomly. You can
          generate teams as often as you like; each result is saved under{" "}
          <strong>Teams</strong>.
        </p>
      </div>
    ),
    current: false,
    completed: false,
    enabled: true,
  },
}
