"use client"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Action, NonEmptyArray } from "@/types"
import { CheckIcon } from "lucide-react"
import { ReactNode, useEffect, useState } from "react"
export interface StepDefinition {
  enabled: boolean;
  current: boolean;
  completed: boolean;
  title: string;
  description: string | ReactNode;
  action?: Action;
}

interface StepDetailCardProps {
  steps: NonEmptyArray<StepDefinition>;
}

export const SetupStepDetailCard = ({ steps }: StepDetailCardProps) => {
  const [selectedStepIndex, setSelectedStepIndex] = useState(0)
  const selectedStep = steps[selectedStepIndex]

  useEffect(() => {
    const initialIndex = steps.findIndex((step) => step.current)
    if (initialIndex === -1) return
    setSelectedStepIndex(initialIndex)
  }, [steps])

  return (
    <div className="lg:min-h-[50dvh] flex flex-col lg:flex-row">
      <div className="p-6 pt-8 lg:p-12 flex-[3] flex flex-col gap-8 justify-between border-b lg:border-r lg:border-b-0">
        <div className="flex flex-col gap-6 text-sm lg:text-base leading-normal">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-muted-foreground">
              Step {selectedStepIndex + 1} of {steps.length}
              {selectedStep.completed && " · Done"}
            </p>
            <h2 className="font-semibold text-lg lg:text-2xl">
              {selectedStep.title}
            </h2>
          </div>
          {selectedStep.description}
        </div>
        <div className="flex gap-2 flex-wrap">
          {selectedStep.action && (
            // wrapper carries the tooltip, since disabled buttons ignore pointer events
            <span
              title={
                selectedStep.action.disabled
                  ? selectedStep.action.disabledReason
                  : undefined
              }
            >
              <Button
                onClick={selectedStep.action.onClick}
                loading={selectedStep.action.loading}
                disabled={selectedStep.action.disabled}
                // repeating a finished step is possible, but not the main thing to do
                variant={selectedStep.completed ? "outline" : "default"}
              >
                {selectedStep.action.content}
              </Button>
            </span>
          )}
        </div>
      </div>
      <ol className="flex-[2]" aria-label="Setup steps">
        {steps.map((step, index) => {
          const isSelected = index === selectedStepIndex
          const isDone = step.enabled && step.completed
          return (
            <li key={`step-${index}`} className="border-b last:border-b-0 lg:last:border-b">
              <button
                type="button"
                disabled={!step.enabled}
                aria-current={isSelected ? "step" : undefined}
                className={cn(
                  "flex w-full items-center gap-4 border-l-[3px] px-6 py-4 text-left transition lg:gap-5",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  isSelected
                    ? "border-l-highlight bg-accent"
                    : "border-l-transparent",
                  step.enabled && !isSelected && "hover:bg-muted",
                  !step.enabled && "opacity-40",
                )}
                onClick={() => step.enabled && setSelectedStepIndex(index)}
              >
                <span
                  className={cn(
                    "flex-shrink-0 inline-flex items-center justify-center rounded-full w-[2rem] h-[2rem] text-sm font-semibold lg:w-[2.5rem] lg:h-[2.5rem]",
                    // done: filled, next step: outlined, others: grey
                    isDone
                      ? "bg-primary text-primary-foreground"
                      : step.current
                        ? "border-2 border-primary bg-background text-primary"
                        : "bg-secondary text-secondary-foreground",
                  )}
                >
                  {isDone ? (
                    <CheckIcon aria-label="Done" className="w-5" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="flex gap-2 items-center justify-between w-full">
                  <span className="text-sm lg:text-base">{step.title}</span>
                  {step.current && (
                    <span className="shrink-0 rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-accent-foreground">
                      Next step
                    </span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
