"use client"

import React, { useState } from "react"
import { Form, Formik, FormikErrors } from "formik"
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { DragHandleDots2Icon } from "@radix-ui/react-icons"
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { useTeamGenerationOptions } from "@/hooks/use-team-generation-options"
import {
  GenerateTeamsRequest,
  TeamFormationCriterionType,
  TeamGenerationAttribute,
  TeamGenerationOptions,
} from "@/_temp_types/teamGeneration"
import {
  CriterionErrors,
  CriterionFormValue,
  DEFAULT_TEAM_SIZE,
  DEFAULT_TOKENISM_MIN_COUNT,
  MIN_TEAM_SIZE,
  TeamFormationFormValues,
  buildGenerateTeamsRequest,
  computeTeamDistribution,
  describeTeamDistribution,
  isValid,
  validateTeamFormationSettings,
} from "@/lib/team-formation"

const CRITERION_TYPES: Record<
  TeamFormationCriterionType,
  { label: string; addLabel: string; description: string }
> = {
  distribute: {
    label: "Distribute",
    addLabel: "Distribute attribute",
    description: "Mix the values across the teams (heterogeneous teams).",
  },
  cluster: {
    label: "Cluster",
    addLabel: "Cluster attribute",
    description: "Put students with the same value into the same team (homogeneous teams).",
  },
  tokenism: {
    label: "Tokenism protection",
    addLabel: "Tokenism protection",
    description:
      "No student of the group is alone in a team: a team has none or at least the minimum number of them.",
  },
}

const INITIAL_VALUES: TeamFormationFormValues = {
  teamSize: DEFAULT_TEAM_SIZE,
  criteria: [],
}

let criterionCounter = 0
const newCriterion = (type: TeamFormationCriterionType): CriterionFormValue => ({
  key: `criterion-${++criterionCounter}`,
  type,
  attributeId: null,
  optionId: null,
  minCount: DEFAULT_TOKENISM_MIN_COUNT,
})

export const TeamFormationSettingsDialog = ({
  open,
  setOpen,
  isPending,
  onSubmit,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  isPending: boolean;
  onSubmit: (request: GenerateTeamsRequest) => Promise<void>;
}) => {
  const { data: options, isPending: isLoading, isError } =
    useTeamGenerationOptions({ enabled: open })
  // keep the last settings, so the teacher can adjust them after generating teams
  const [lastValues, setLastValues] =
    useState<TeamFormationFormValues>(INITIAL_VALUES)

  const hasOptions =
    !!options && typeof options.num_students === "number" && Array.isArray(options.attributes)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Team formation settings</DialogTitle>
          <DialogDescription>
            Choose the team size and the criteria for the teams. The order of the
            criteria is their priority. Without criteria, the teams are formed randomly.
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading students and attributes...</p>
        ) : isError || !hasOptions ? (
          <p className="text-sm text-red-500">
            The students and attributes of this course could not be loaded.
          </p>
        ) : (
          <TeamFormationSettingsForm
            options={options}
            initialValues={lastValues}
            isPending={isPending}
            onCancel={() => setOpen(false)}
            onSubmit={async (values) => {
              setLastValues(values)
              try {
                await onSubmit(buildGenerateTeamsRequest(values, options.num_students))
                setOpen(false)
              } catch {
                // the error toast is shown by useGenerateTeams; keep the dialog open
              }
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

const TeamFormationSettingsForm = ({
  options,
  initialValues,
  isPending,
  onCancel,
  onSubmit,
}: {
  options: TeamGenerationOptions;
  initialValues: TeamFormationFormValues;
  isPending: boolean;
  onCancel: () => void;
  onSubmit: (values: TeamFormationFormValues) => Promise<void>;
}) => {
  // errors of a criterion are shown once it was edited or after a submit attempt
  const [editedCriteria, setEditedCriteria] = useState<Set<string>>(new Set())
  const markEdited = (key: string) =>
    setEditedCriteria((previous) => new Set(previous).add(key))

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  return (
    <Formik<TeamFormationFormValues>
      initialValues={initialValues}
      validate={(values) =>
        validateTeamFormationSettings(values, options) as FormikErrors<TeamFormationFormValues>
      }
      validateOnMount
      onSubmit={onSubmit}
    >
      {({ values, errors, touched, submitCount, setFieldValue, setFieldTouched, isSubmitting }) => {
        const submitted = submitCount > 0
        const showTeamSizeError = !!errors.teamSize && (submitted || !!touched.teamSize)
        const distribution =
          typeof values.teamSize === "number"
            ? computeTeamDistribution(options.num_students, values.teamSize)
            : null
        const criteriaErrors = errors.criteria as string | (CriterionErrors | undefined)[] | undefined

        const setCriteria = (criteria: CriterionFormValue[]) =>
          setFieldValue("criteria", criteria)
        const updateCriterion = (index: number, patch: Partial<CriterionFormValue>) => {
          markEdited(values.criteria[index].key)
          setCriteria(
            values.criteria.map((criterion, i) =>
              i === index ? { ...criterion, ...patch } : criterion,),
          )
        }
        const moveCriterion = (from: number, to: number) => {
          if (to < 0 || to >= values.criteria.length) return
          setCriteria(arrayMove(values.criteria, from, to))
        }
        const onDragEnd = ({ active, over }: DragEndEvent) => {
          if (!over || active.id === over.id) return
          const keys = values.criteria.map((criterion) => criterion.key)
          moveCriterion(keys.indexOf(String(active.id)), keys.indexOf(String(over.id)))
        }

        return (
          <Form className="grid gap-6">
            <section className="grid gap-2">
              <Label htmlFor="teamSize">Team size</Label>
              <Input
                id="teamSize"
                name="teamSize"
                type="number"
                min={MIN_TEAM_SIZE}
                max={options.num_students || undefined}
                step={1}
                className={cn("w-32", showTeamSizeError && "border-red-500")}
                aria-invalid={showTeamSizeError}
                value={values.teamSize}
                onChange={(event) =>
                  setFieldValue(
                    "teamSize",
                    event.target.value === "" ? "" : Number(event.target.value),
                  )
                }
                onBlur={() => setFieldTouched("teamSize", true)}
              />
              {showTeamSizeError ? (
                <FieldError message={errors.teamSize} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  {options.num_students} students
                  {distribution && ` → ${describeTeamDistribution(distribution)}`}
                </p>
              )}
            </section>

            <section className="grid gap-2">
              <div>
                <Label>Criteria</Label>
                <p className="text-sm text-muted-foreground">
                  Drag the criteria (or use the arrows) to order them. The first
                  criterion is the most important: if criteria conflict, the
                  higher one wins.
                </p>
              </div>

              {options.attributes.length === 0 ? (
                <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
                  This course has no student attributes yet, so no criteria can be
                  selected. The teams will be formed <strong>randomly</strong>, only the
                  team size is used. To use criteria, import grades from the LMS or
                  create the test course (see documentation).
                </p>
              ) : values.criteria.length === 0 && (
                <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
                  No criteria selected: the teams will be formed <strong>randomly</strong>,
                  only the team size is used.
                </p>
              )}

              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext
                  items={values.criteria.map((criterion) => criterion.key)}
                  strategy={verticalListSortingStrategy}
                >
                  <ol className="grid gap-2">
                    {values.criteria.map((criterion, index) => (
                      <CriterionRow
                        key={criterion.key}
                        criterion={criterion}
                        index={index}
                        count={values.criteria.length}
                        attributes={options.attributes}
                        errors={Array.isArray(criteriaErrors) ? criteriaErrors[index] : undefined}
                        showErrors={submitted || editedCriteria.has(criterion.key)}
                        onChange={(patch) => updateCriterion(index, patch)}
                        onMove={(to) => moveCriterion(index, to)}
                        onRemove={() =>
                          setCriteria(values.criteria.filter((_, i) => i !== index))
                        }
                      />
                    ))}
                  </ol>
                </SortableContext>
              </DndContext>

              {typeof criteriaErrors === "string" && submitted && (
                <FieldError message={criteriaErrors} />
              )}

              <div className="flex flex-wrap gap-2">
                {(Object.keys(CRITERION_TYPES) as TeamFormationCriterionType[]).map((type) => (
                  <Button
                    key={type}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={options.attributes.length === 0}
                    onClick={() => setCriteria([...values.criteria, newCriterion(type)])}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    {CRITERION_TYPES[type].addLabel}
                  </Button>
                ))}
              </div>
            </section>

            <DialogFooter className="items-center gap-2">
              {submitted && !isValid(errors) && (
                <p className="text-sm text-red-500 sm:mr-auto">
                  Please fix the highlighted settings.
                </p>
              )}
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              <Button type="submit" loading={isPending || isSubmitting}>
                Generate teams
              </Button>
            </DialogFooter>
          </Form>
        )
      }}
    </Formik>
  )
}

const CriterionRow = ({
  criterion,
  index,
  count,
  attributes,
  errors,
  showErrors,
  onChange,
  onMove,
  onRemove,
}: {
  criterion: CriterionFormValue;
  index: number;
  count: number;
  attributes: TeamGenerationAttribute[];
  errors?: CriterionErrors;
  showErrors: boolean;
  onChange: (patch: Partial<CriterionFormValue>) => void;
  onMove: (to: number) => void;
  onRemove: () => void;
}) => {
  const { attributes: dragAttributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: criterion.key })
  const style: React.CSSProperties = {
    transform: transform
      ? `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)`
      : undefined,
    transition,
  }
  const info = CRITERION_TYPES[criterion.type]
  const attribute = attributes.find((a) => a.id === criterion.attributeId)
  const error = (field: keyof CriterionErrors) => (showErrors ? errors?.[field] : undefined)
  const id = (field: string) => `${criterion.key}-${field}`

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-md border bg-background p-3",
        isDragging && "relative z-10 shadow-md",
        showErrors && errors && "border-red-500",
      )}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          className="mt-1 cursor-grab text-muted-foreground"
          aria-label={`Drag to change the priority of criterion ${index + 1}`}
          {...dragAttributes}
          {...listeners}
        >
          <DragHandleDots2Icon className="h-5 w-5" />
        </button>
        <span className="mt-1 w-5 text-sm font-semibold" title="Priority">
          {index + 1}.
        </span>

        <div className="grid flex-1 gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={criterion.type === "tokenism" ? "default" : "secondary"}>
              {info.label}
            </Badge>
            <span className="text-xs text-muted-foreground">{info.description}</span>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <div className="grid gap-1">
              <Label htmlFor={id("attribute")} className="text-xs">Attribute</Label>
              <Select
                value={criterion.attributeId !== null ? String(criterion.attributeId) : ""}
                onValueChange={(value) => onChange({ attributeId: Number(value), optionId: null })}
              >
                <SelectTrigger
                  id={id("attribute")}
                  className={cn(error("attributeId") && "border-red-500")}
                  aria-invalid={!!error("attributeId")}
                >
                  <SelectValue placeholder="Select attribute..." />
                </SelectTrigger>
                <SelectContent>
                  {attributes.map((a) => (
                    <SelectItem key={a.id} value={String(a.id)}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={error("attributeId")} />
            </div>

            {criterion.type === "tokenism" && (
              <>
                <div className="grid gap-1">
                  <Label htmlFor={id("option")} className="text-xs">Group to protect</Label>
                  <Select
                    disabled={!attribute}
                    value={criterion.optionId !== null ? String(criterion.optionId) : ""}
                    onValueChange={(value) => onChange({ optionId: Number(value) })}
                  >
                    <SelectTrigger
                      id={id("option")}
                      className={cn(error("optionId") && "border-red-500")}
                      aria-invalid={!!error("optionId")}
                    >
                      <SelectValue placeholder="Select value..." />
                    </SelectTrigger>
                    <SelectContent>
                      {attribute?.options.map((option) => (
                        <SelectItem key={option.id} value={String(option.id)}>
                          {option.label} ({option.num_students} students)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError message={error("optionId")} />
                </div>
                <div className="grid gap-1">
                  <Label htmlFor={id("minCount")} className="text-xs">
                    At least per team
                  </Label>
                  <Input
                    id={id("minCount")}
                    type="number"
                    min={2}
                    step={1}
                    className={cn(error("minCount") && "border-red-500")}
                    aria-invalid={!!error("minCount")}
                    value={criterion.minCount}
                    onChange={(event) =>
                      onChange({
                        minCount: event.target.value === "" ? "" : Number(event.target.value),
                      })
                    }
                  />
                  <FieldError message={error("minCount")} />
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={index === 0}
            aria-label="Higher priority"
            onClick={() => onMove(index - 1)}
          >
            <ChevronUp className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={index === count - 1}
            aria-label="Lower priority"
            onClick={() => onMove(index + 1)}
          >
            <ChevronDown className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            aria-label="Remove criterion"
            onClick={onRemove}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </li>
  )
}

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="text-xs text-red-500">{message}</p> : null
