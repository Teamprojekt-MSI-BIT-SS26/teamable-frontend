"use client"

import {
  QueryClient,
  QueryClientProvider as TSQueryClientProvider,
} from "@tanstack/react-query"
import { getTokenAuthHeader } from "../../../utils/auth"

function appendTrailingSlashIfNeeded(path: string): string {
  if (path.includes("?")) {
    const [p, ...rest] = path.split("?")
    return `${appendTrailingSlashIfNeeded(p)}?${rest.join()}`
  }
  if (path.endsWith("/")) return path
  return `${path}/`
}

export async function defaultMutationFn<TArgs>(
  path: string,
  args?: TArgs,
  options?: { allowEmptyResponse?: boolean },
) {
  const res = await fetch(
    appendTrailingSlashIfNeeded(
      `${process.env.BACKEND_BASE_URI}/api/v1/${path}`,
    ),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(getTokenAuthHeader() ?? {}),
      },
      body: JSON.stringify(args),
    },
  )

  if (
    options?.allowEmptyResponse &&
    res.headers.get("Content-Length") === "0"
  ) {
    if (!res.ok) throw Error
    return
  }

  const data = await res.json()

  if (!res.ok) {
    throw data
  }
  return data
}

/**
 * Thrown by the default query function when the backend answers with an error,
 * so pages can show an error message instead of rendering the error body as data.
 */
export class ApiError extends Error {
  status: number
  data: unknown

  constructor(status: number, data: unknown) {
    super(`Request failed with status ${status}`)
    this.status = status
    this.data = data
  }
}

export const isApiError = (error: unknown, ...statuses: number[]) =>
  error instanceof ApiError &&
  (statuses.length === 0 || statuses.includes(error.status))

async function defaultQueryFn({ queryKey }: { queryKey: readonly any[] }) {
  const res = await fetch(
    appendTrailingSlashIfNeeded(
      `${process.env.BACKEND_BASE_URI}/api/v1/${queryKey[0] as string}`,
    ),
    {
      headers: {
        ...(getTokenAuthHeader() ?? {}),
      },
    },
  )
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    throw new ApiError(res.status, data)
  }
  return data
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: defaultQueryFn,
      // client errors (e.g. not found, no access) won't go away by retrying
      retry: (failureCount, error) =>
        !isApiError(error, 400, 401, 403, 404) && failureCount < 2,
    },
  },
})

interface QueryClientProviderProps {
  children: React.ReactNode;
}

export const QueryClientProvider = ({ children }: QueryClientProviderProps) => {
  return (
    <TSQueryClientProvider client={queryClient}>
      {children}
    </TSQueryClientProvider>
  )
}
