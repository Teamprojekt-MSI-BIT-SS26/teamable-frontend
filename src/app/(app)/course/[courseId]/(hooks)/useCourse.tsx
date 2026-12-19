"use client"

import NavbarPlain from "@/components/NavbarPlain"
import { LoadErrorState, LoadingState } from "@/components/StateMessage"
import { isApiError } from "@/app/(providers)/query-client-provider"
import {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
  useState,
} from "react"
import { useParams } from "next/navigation"
import {Course, CourseSection} from "@/_temp_types/course"
import { useQuery } from "@tanstack/react-query"
import { LmsType } from "@/_temp_types/organization"
import { getLmsConfig, LmsConfig } from "@/lib/lms"

interface CourseContextType {
  courseId: number;
  courseName: string;
  sections: CourseSection[];
  lmsType: LmsType | null;
  lms: LmsConfig;
};

const CourseContext = createContext<CourseContextType>({} as CourseContextType)

const useCourseQuery = ({ courseId }: { courseId: number }) => {
  const courseQuery = useQuery<unknown, unknown, Course>({
    queryKey: [`courses/${courseId}`],
  })

  return {
    getCourseAsync: courseQuery.refetch,
    ...courseQuery,
  }
}

export const CourseProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const { courseId } = useParams<{ courseId: string }>()
  const {
    data: course,
    getCourseAsync,
    isLoading,
    error,
    refetch,
  } = useCourseQuery({ courseId: Number(courseId) })

  useEffect(() => {
    if (courseId) {
      void getCourseAsync()
    }
  }, [getCourseAsync, courseId])

  if (isLoading) {
    return (
      <>
        <NavbarPlain />
        <LoadingState label="Loading your course..." className="py-32" />
      </>
    )
  }

  if (!course || !("id" in course)) {
    return (
      <>
        <NavbarPlain />
        <main className="container py-16">
          <div className="rounded-xl border bg-card shadow-sm">
            {isApiError(error, 404) ? (
              <LoadErrorState
                what="this course"
                error={error}
                actions={
                  <p className="text-sm text-muted-foreground">
                    Please open Teamable again from your course in your learning platform (e.g. Moodle).
                  </p>
                }
              />
            ) : (
              <LoadErrorState
                what="this course"
                error={error}
                onRetry={() => void refetch()}
              />
            )}
          </div>
        </main>
      </>
    )
  }

  return (
    <CourseContext.Provider
      value={{
        courseId: course.id,
        courseName: course.name,
        sections: course.sections,
        lmsType: course.organization.lms_type,
        lms: getLmsConfig(course.organization.lms_type),
      }}
    >
      {children}
    </CourseContext.Provider>
  )
}

export const useCourse = (): CourseContextType => {
  return useContext(CourseContext)
}
