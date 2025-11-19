"use client"

import { useState, useCallback } from "react"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { authService } from "../services/auth-service"

interface LoginResult {
  success: boolean
  data?: any
  error?: string
  debug?: any
}

export const useEnhancedAuth = () => {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string>("")
  const [debugInfo, setDebugInfo] = useState<any>(null)

  const validateEmail = (email: string): boolean => {
    if (!email.includes("@")) return false

    const domain = email.split("@")[1]
    const validDomains = [
      "vendeur.com",
      "commerciale.com",
      "livreur.com",
      "comptable.com",
      "receptionist.com",
      "operateur.com",
      "achat.com",
    ]

    return validDomains.includes(domain)
  }

  const saveUserData = async (id: string, email: string, nom: string, prenom: string) => {
    try {
      await AsyncStorage.multiSet([
        ["userId", id.toString()],
        ["email", email],
        ["fullname", `${nom} ${prenom}`],
        ["loginTimestamp", Date.now().toString()],
      ])
      console.log("User data saved successfully!")
    } catch (error) {
      console.error("Error saving user data:", error)
      throw new Error("Failed to save user data")
    }
  }

  const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    try {
      setError("")
      setIsLoading(true)
      setDebugInfo(null)

      // Validate email format and domain
      if (!validateEmail(email)) {
        const errorMsg = !email.includes("@") ? "Invalid email format" : "Invalid email domain"
        setError(errorMsg)
        return { success: false, error: errorMsg }
      }

      console.log("Starting enhanced login process...")

      // Try the enhanced login service
      const result = await authService.login(email, password)

      if (result.success && result.data) {
        await saveUserData(
          result.data.id || result.data.user_id,
          email,
          result.data.nom || result.data.first_name || "",
          result.data.prenom || result.data.last_name || "",
        )

        return {
          success: true,
          data: {
            ...result.data,
            userRole: email.split("@")[1],
          },
        }
      } else {
        const errorMsg = result.error || "Login failed"
        setError(errorMsg)
        return { success: false, error: errorMsg }
      }
    } catch (error: any) {
      console.error("Enhanced login error:", error)
      const errorMessage = error.message || "Connection error. Please try again."
      setError(errorMessage)
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }, [])

  const loginWithDebug = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    try {
      setError("")
      setIsLoading(true)

      if (!validateEmail(email)) {
        const errorMsg = !email.includes("@") ? "Invalid email format" : "Invalid email domain"
        setError(errorMsg)
        return { success: false, error: errorMsg }
      }

      console.log("Starting debug login process...")

      const result = await authService.loginWithDebug(email, password)
      setDebugInfo(result.debug)

      if (result.success && result.data) {
        await saveUserData(
          result.data.id || result.data.user_id,
          email,
          result.data.nom || result.data.first_name || "",
          result.data.prenom || result.data.last_name || "",
        )

        return {
          success: true,
          data: {
            ...result.data,
            userRole: email.split("@")[1],
          },
          debug: result.debug,
        }
      } else {
        const errorMsg = result.error || "Login failed"
        setError(errorMsg)
        return { success: false, error: errorMsg, debug: result.debug }
      }
    } catch (error: any) {
      console.error("Debug login error:", error)
      const errorMessage = error.message || "Connection error. Please try again."
      setError(errorMessage)
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await AsyncStorage.multiRemove(["userId", "email", "fullname", "authToken", "loginTimestamp", "auth_cookies"])
    } catch (error) {
      console.error("Error during logout:", error)
    }
  }, [])

  return {
    login,
    loginWithDebug,
    logout,
    isLoading,
    error,
    debugInfo,
    setError,
  }
}
