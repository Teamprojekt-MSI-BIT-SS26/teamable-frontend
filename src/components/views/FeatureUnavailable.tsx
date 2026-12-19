"use client"

import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { StateMessage } from "@/components/StateMessage"
import { buttonVariants } from "@/components/ui/button"
import PageView from "@/components/views/Page"
import Link from "next/link"

/**
 * Placeholder for course pages that are not built yet, so that users who open
 * them by URL get an explanation and a way back instead of a broken page.
 */
const FeatureUnavailable = ({ title }: { title: string }) => {
  const { courseId } = useCourse()
  return (
    <PageView title={title}>
      <StateMessage
        title="This page is not available yet"
        description="We are still working on this feature. You can form teams without it."
        actions={
          <Link href={`/course/${courseId}/setup`} className={buttonVariants()}>
            Back to setup
          </Link>
        }
      />
    </PageView>
  )
}

export default FeatureUnavailable
