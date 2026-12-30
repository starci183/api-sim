import { apiUrl } from "@/modules/config"
import type { SignInOptions } from "@/modules/types"
import { callSimulation } from "../sim/client"
import { signInOptions } from "./schemas"

/** `GET /auth/options`: whether Google is on and who may make an account. */
export const getSignInOptions = (): Promise<SignInOptions> =>
    callSimulation({ method: "GET", path: `${apiUrl()}/auth/options`, answer: signInOptions, isPublic: true })
