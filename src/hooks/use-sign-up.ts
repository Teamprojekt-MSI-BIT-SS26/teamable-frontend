"use client"
import {
  SignUpArgs,
  SignUpErrorResponse,
  SignUpResponse,
} from "@/_temp_types/accounts"
import { useMutation } from "@tanstack/react-query"
import { useToast } from "@/hooks/use-toast"
import { useLogin } from "./use-login"
import { defaultMutationFn } from "@/app/(providers)/query-client-provider"

export const useSignUp = () => {
  const { toast } = useToast()
  const { loginAsync } = useLogin()

  const mutation = useMutation<SignUpResponse, SignUpErrorResponse, SignUpArgs>(
    {
      mutationFn: async (args) => defaultMutationFn(`accounts/sign-up/`, args),
      onSuccess: async (data, variables) => {
        toast({
          title: "Thank you!",
          description: "Your account has been created successfully.",
        })
        await loginAsync({
          email: data.email,
          password: variables.password,
        })
      },
      onError: (error) => {
        if (!error || typeof error !== "object") {
          // e.g. the server can't be reached: without this, nothing would happen
          toast({
            variant: "destructive",
            title: "Unable to sign up",
            description: "Please check your internet connection and try again.",
          })
          return
        }
        if ("token" in error) {
          console.error(error.token.join(","))
          toast({
            variant: "destructive",
            title: "Unable to sign up",
            description:
              "This sign-up link is invalid or has expired. Please open Teamable again from your course.",
          })
        }
        if ("non_field_errors" in error) {
          toast({
            variant: "destructive",
            title: "Unable to sign up",
            description: error.non_field_errors?.join("\n"),
          })
        }
      },
    },
  )

  return {
    signUpAsync: mutation.mutateAsync,
    ...mutation,
  }
}
