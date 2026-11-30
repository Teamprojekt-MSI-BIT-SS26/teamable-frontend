import { ReactNode } from "react"

export type NonEmptyArray<T> = [T, ...T[]];

export interface Action {
  onClick: () => void;
  content: ReactNode;
  loading: boolean;
  disabled?: boolean;
  /** Shown as a tooltip when the action is disabled. */
  disabledReason?: string;
}
