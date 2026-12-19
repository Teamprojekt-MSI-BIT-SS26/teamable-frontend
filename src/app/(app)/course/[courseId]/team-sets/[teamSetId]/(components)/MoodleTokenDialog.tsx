"use client"

import React, { useState } from "react"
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
import { useSaveMoodleToken } from "@/hooks/use-save-moodle-token"

export const MoodleTokenDialog = ({
  open,
  setOpen,
  reason,
  onSaved,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Why the token is needed, e.g. the backend's message for an invalid token. */
  reason?: string;
  onSaved: () => void;
}) => {
  const [token, setToken] = useState("")
  const { mutate: saveToken, isPending, error, reset } = useSaveMoodleToken()

  const close = (value: boolean) => {
    setOpen(value)
    if (!value) {
      setToken("")
      reset()
    }
  }

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    saveToken(
      { token: token.trim() },
      {
        onSuccess: () => {
          close(false)
          onSaved()
        },
      },
    )
  }

  const errorMessage =
    error && typeof error.error === "string"
      ? error.error
      : error
        ? "The token could not be saved."
        : undefined

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Connect your Moodle account</DialogTitle>
            <DialogDescription>
              To create the groups in Moodle, Teamable needs your Moodle web
              service token. You only have to enter it once.
            </DialogDescription>
          </DialogHeader>
          {reason && <p className="text-sm text-destructive">{reason}</p>}
          <ol className="text-sm list-decimal pl-5 text-muted-foreground">
            <li>Open Moodle and click your profile picture.</li>
            <li>Go to Preferences → Security keys.</li>
            <li>
              Click &quot;Reset&quot; next to the service &quot;Teamable&quot;. Moodle
              shows the new key only once: copy it.
            </li>
          </ol>
          <div className="flex flex-col gap-2">
            <Label htmlFor="moodle-token">Token</Label>
            <Input
              id="moodle-token"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
            {errorMessage && <p className="text-sm text-destructive">{errorMessage}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!token.trim() || isPending}>
              {isPending ? "Saving..." : "Save and export"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
