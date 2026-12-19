"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Formik, FormikHelpers, useFormikContext } from "formik"
import * as Yup from "yup"
import { InputErrorMessage } from "@/components/InputErrorMessage"
import { useSignUp } from "@/hooks/use-sign-up"
import { useSearchParams } from "next/navigation"

interface SignUpFormValues {
  email: string;
  password: string;
}

export const SignupForm = () => {
  const { signUpAsync } = useSignUp()
  const token = useSearchParams().get("token")

  const onSubmit = async (
    values: SignUpFormValues,
    formikHelpers: FormikHelpers<SignUpFormValues>,
  ) => {
    try {
      await signUpAsync({
        email: values.email,
        password: values.password,
        token,
      })
    } catch (error: any) {
      "email" in error &&
        formikHelpers.setFieldError("email", error.email.join(", "))
      "password" in error &&
        formikHelpers.setFieldError("password", error.password.join(", "))
    }
  }

  return (
    <Formik
      initialValues={{ email: "", password: "" }}
      onSubmit={onSubmit}
      validationSchema={Yup.object({
        email: Yup.string()
          .email("Please enter a valid email address.")
          .required("Please enter your email."),
        password: Yup.string()
          .min(8, "Your password must be at least 8 characters long.")
          .required("Please choose a password."),
      })}
      validateOnChange={false}
    >
      <SignUpFormFields />
    </Formik>
  )
}

const SignUpFormFields = () => {
  const {
    isSubmitting,
    values,
    submitForm,
    handleChange,
    handleBlur,
    handleSubmit,
  } = useFormikContext<SignUpFormValues>()

  return (
    <form className={cn("grid gap-6")} onSubmit={handleSubmit}>
      <div className="grid gap-3">
        <div className="grid gap-1">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            placeholder="name@example.com"
            type="email"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect="off"
            onChange={handleChange}
            onBlur={handleBlur}
            disabled={isSubmitting}
            value={values.email}
          />
          <InputErrorMessage id="email" name="email" />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoCapitalize="none"
            autoCorrect="off"
            onChange={handleChange}
            onBlur={handleBlur}
            disabled={isSubmitting}
            value={values.password}
          />
          <div>
            <InputErrorMessage id="password" name="password" />
          </div>
        </div>
        <Button
          // not disabled when invalid: clicking shows what is missing
          loading={isSubmitting}
          onClick={(e) => {
            e.preventDefault()
            void submitForm()
          }}
        >
          Create account
        </Button>
      </div>
    </form>
  )
}
