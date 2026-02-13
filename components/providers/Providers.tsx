"use client"

import { AuthProvider } from "@/contexts/AuthContext"

/**
 * 앱 전역 Provider 래퍼
 * @description Layout에서 사용하며, 인증 등 클라이언트 컨텍스트를 제공한다
 */
export const Providers: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <AuthProvider>{children}</AuthProvider>
}
