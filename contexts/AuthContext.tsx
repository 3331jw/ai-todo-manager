"use client"

import * as React from "react"
import { createClient } from "@/lib/supabase/client"

/** 인증된 사용자 정보 타입 */
export interface AuthUser {
  id: string
  email: string
  displayName: string
}

/** AuthContext 값 타입 */
interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  signOut: () => Promise<void>
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined)

/** Supabase Auth 사용자 → AuthUser 변환 */
const mapAuthUser = (authUser: { id: string; email?: string; user_metadata?: { display_name?: string } }): AuthUser => ({
  id: authUser.id,
  email: authUser.email ?? "",
  displayName: authUser.user_metadata?.display_name ?? "",
})

/**
 * 인증 상태를 전역으로 제공하는 Provider
 * @description Supabase onAuthStateChange로 로그인/로그아웃을 실시간 반영한다
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const supabase = React.useMemo(() => createClient(), [])
  const [user, setUser] = React.useState<AuthUser | null>(null)
  const [loading, setLoading] = React.useState(true)

  /** 초기 세션 조회 및 onAuthStateChange 구독 */
  React.useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        setUser(mapAuthUser(session.user))
      } else {
        setUser(null)
      }
      setLoading(false)
    }

    init()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          setUser(mapAuthUser(session.user))
        } else {
          setUser(null)
        }
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [supabase])

  /** 로그아웃 */
  const signOut = React.useCallback(async () => {
    await supabase.auth.signOut()
    setUser(null)
  }, [supabase])

  const value: AuthContextValue = React.useMemo(
    () => ({ user, loading, signOut }),
    [user, loading, signOut]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

/**
 * 인증 컨텍스트 훅
 * @description AuthProvider 하위에서만 사용 가능
 */
export const useAuth = (): AuthContextValue => {
  const ctx = React.useContext(AuthContext)
  if (ctx === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return ctx
}
