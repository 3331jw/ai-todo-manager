"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  CheckCircle2Icon,
  EyeIcon,
  EyeOffIcon,
  Loader2Icon,
  SparklesIcon,
} from "lucide-react"

import { useAuth } from "@/contexts/AuthContext"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"

/**
 * 로그인 페이지 컴포넌트
 * @description 이메일/비밀번호 기반 로그인 폼과 서비스 소개를 제공한다
 */
const LoginPage = () => {
  const router = useRouter()
  const { user, loading } = useAuth()
  const supabase = createClient()

  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  /** 이미 로그인된 사용자 → 메인 페이지로 리다이렉트 */
  React.useEffect(() => {
    if (loading) return
    if (user) {
      router.replace("/")
    }
  }, [loading, user, router])

  /** 폼 유효성 검사 */
  const isValid = email.trim().length > 0 && password.length >= 6

  /** 로그인 제출 핸들러 */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!isValid) return

    setIsLoading(true)
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (signInError) {
        console.error("[로그인 실패]", signInError)

        // Supabase 에러 메시지를 사용자 친화적 한글로 변환
        if (signInError.message.includes("Invalid login credentials")) {
          setError("이메일 또는 비밀번호가 올바르지 않습니다.")
        } else if (signInError.message.includes("Email not confirmed")) {
          setError("이메일 인증이 완료되지 않았습니다. 메일함을 확인해 주세요.")
        } else {
          setError("로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.")
        }
        return
      }

      // 로그인 성공 → 메인 페이지로 이동
      router.push("/")
    } catch (err) {
      console.error("[로그인 실패]", err)
      setError("로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.")
    } finally {
      setIsLoading(false)
    }
  }

  /* ---------- 이미 로그인된 경우 리다이렉트 대기 ---------- */

  if (loading || user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-muted-foreground text-sm">
          {loading ? "로딩 중..." : "메인으로 이동 중..."}
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen">
      {/* 좌측: 서비스 소개 영역 */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-primary p-12 text-primary-foreground">
        <div>
          {/* 서비스 로고 */}
          <div className="flex items-center gap-2">
            <div className="flex size-10 items-center justify-center rounded-lg bg-white/20">
              <CheckCircle2Icon className="size-6" />
            </div>
            <span className="text-xl font-bold">AI Todo</span>
          </div>
        </div>

        {/* 서비스 소개 */}
        <div className="space-y-6">
          <h1 className="text-4xl font-bold leading-tight">
            AI로 더 스마트하게,
            <br />
            할 일을 관리하세요
          </h1>
          <p className="text-lg text-primary-foreground/80 leading-relaxed">
            자연어로 할 일을 입력하면 AI가 자동으로 구조화합니다.
            <br />
            일일·주간 분석으로 생산성을 높여보세요.
          </p>

          {/* 핵심 기능 리스트 */}
          <div className="space-y-4 pt-4">
            <FeatureItem
              icon={<SparklesIcon className="size-5" />}
              title="AI 자동 구조화"
              description="자연어 입력을 할 일로 자동 변환"
            />
            <FeatureItem
              icon={<CheckCircle2Icon className="size-5" />}
              title="스마트 할 일 관리"
              description="우선순위, 카테고리, 마감일 기반 관리"
            />
            <FeatureItem
              icon={
                <svg
                  className="size-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
              }
              title="생산성 분석"
              description="일일·주간 요약과 완료율 통계"
            />
          </div>
        </div>

        {/* 하단 저작권 */}
        <p className="text-sm text-primary-foreground/60">
          © 2026 AI Todo Manager. All rights reserved.
        </p>
      </div>

      {/* 우측: 로그인 폼 영역 */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        {/* 모바일 로고 (lg 미만에서만 표시) */}
        <div className="mb-8 flex items-center gap-2 lg:hidden">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <CheckCircle2Icon className="size-6" />
          </div>
          <span className="text-xl font-bold">AI Todo</span>
        </div>

        <Card className="w-full max-w-sm">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">로그인</CardTitle>
            <CardDescription>
              이메일과 비밀번호를 입력해 주세요
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* 에러 메시지 */}
              {error && (
                <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </div>
              )}

              {/* 이메일 입력 */}
              <div className="space-y-2">
                <Label htmlFor="email">이메일</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  autoComplete="email"
                  required
                />
              </div>

              {/* 비밀번호 입력 */}
              <div className="space-y-2">
                <Label htmlFor="password">비밀번호</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="6자 이상 입력해 주세요"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    autoComplete="current-password"
                    required
                    minLength={6}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "비밀번호 숨기기" : "비밀번호 보기"
                    }
                  >
                    {showPassword ? (
                      <EyeOffIcon className="size-4" />
                    ) : (
                      <EyeIcon className="size-4" />
                    )}
                  </Button>
                </div>
              </div>

              {/* 로그인 버튼 */}
              <Button
                type="submit"
                className="w-full"
                disabled={!isValid || isLoading}
              >
                {isLoading && <Loader2Icon className="animate-spin" />}
                로그인
              </Button>
            </form>
          </CardContent>

          <Separator />

          <CardFooter className="justify-center py-4">
            <p className="text-sm text-muted-foreground">
              아직 계정이 없으신가요?{" "}
              <Link
                href="/signup"
                className="font-medium text-primary hover:underline"
              >
                회원가입
              </Link>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}

export default LoginPage

/* ---------- 내부 컴포넌트 ---------- */

/** FeatureItem 컴포넌트의 Props */
interface FeatureItemProps {
  icon: React.ReactNode
  title: string
  description: string
}

/**
 * 서비스 소개 영역의 기능 항목 컴포넌트
 * @description 아이콘, 제목, 설명으로 구성된 단일 기능을 표시한다
 */
const FeatureItem: React.FC<FeatureItemProps> = ({
  icon,
  title,
  description,
}) => {
  return (
    <div className="flex items-start gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/10">
        {icon}
      </div>
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-sm text-primary-foreground/70">{description}</p>
      </div>
    </div>
  )
}
