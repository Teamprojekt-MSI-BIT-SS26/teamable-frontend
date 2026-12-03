import React, { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { GradeSourceAttributeSelector } from "@/components/GradeSourceAttributeSelector"
import { Button } from "@/components/ui/button"

export const GenerateTeamsAttributeSelector = ({
  open,
  setOpen,
  isPending,
  onSubmit,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  isPending: boolean;
  onSubmit: (args: { attribute?: number }) => void;
}) => {
  const [selectedGradeAttribute, setSelectedGradeAttribute] = useState<
    { id: number; name: string } | undefined
  >()

  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        if (isPending) return
        setOpen(open)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Select a grade source</DialogTitle>
          <DialogDescription>
            Optionally select a grade attribute to use for team generation.
          </DialogDescription>
        </DialogHeader>
        <GradeSourceAttributeSelector
          onSelect={async ({ gradeAttribute }) => {
            setSelectedGradeAttribute(gradeAttribute)
          }}
        />
        <p role="status" aria-live="polite" className="text-sm">
          {isPending &&
            "Generating teams. This can take up to two minutes, please keep this page open."}
        </p>
        <DialogFooter>
          <Button
            type="submit"
            loading={isPending}
            onClick={() => onSubmit({ attribute: selectedGradeAttribute?.id })}
          >
            Generate teams
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
