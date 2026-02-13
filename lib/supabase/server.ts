/**
 * 서버 컴포넌트용 Supabase 클라이언트
 * @description 서버 환경(RSC, Server Actions, Route Handlers)에서 사용하는 Supabase 인스턴스를 생성한다
 */

import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export const createClient = async () => {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server Component에서 호출될 경우 쿠키 설정이 불가하므로 무시한다.
            // Middleware나 Server Action에서는 정상 동작한다.
          }
        },
      },
    }
  )
}
