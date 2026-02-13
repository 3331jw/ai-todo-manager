/**
 * 클라이언트 컴포넌트용 Supabase 클라이언트
 * @description 브라우저 환경에서 사용하는 Supabase 인스턴스를 생성한다
 */

import { createBrowserClient } from "@supabase/ssr"

export const createClient = () =>
  createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  )
