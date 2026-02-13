"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  CheckCircle2Icon,
  EyeIcon,
  EyeOffIcon,
  Loader2Icon,
  MailIcon,
  SparklesIcon,
  UserPlusIcon,
} from "lucide-react"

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
 * 회원가입 페이지 컴포넌트
 * @description 이메일/비밀번호 기반 회원가입 폼과 서비스 소개를 제공한다
 */
const SignupPage = () => {
  const router = useRouter()
  const supabase = createClient()

  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [isEmailSent, setIsEmailSent] = React.useState(false)

  /** 비밀번호 불일치 여부 (입력 중에만 표시) */
  const isPasswordMismatch =
    confirmPassword.length > 0 && password !== confirmPassword

  /** 폼 유효성 검사 */
  const isValid =
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    password.length >= 6 &&
    password === confirmPassword

  /** 회원가입 제출 핸들러 */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!isValid) return

    if (password !== confirmPassword) {
      setError("비밀번호가 일치하지 않습니다.")
      return
    }

    setIsLoading(true)
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: name.trim(),
          },
        },
      })

      if (signUpError) {
        console.error("[회원가입 실패]", signUpError)

        // Supabase 에러 메시지를 사용자 친화적 한글로 변환
        if (signUpError.message.includes("already registered")) {
          setError("이미 가입된 이메일입니다. 로그인을 시도해 주세요.")
        } else if (signUpError.message.includes("valid email")) {
          setError("올바른 이메일 형식을 입력해 주세요.")
        } else if (signUpError.message.includes("password")) {
          setError("비밀번호가 조건을 충족하지 않습니다. 6자 이상 입력해 주세요.")
        } else {
          setError("회원가입에 실패했습니다. 잠시 후 다시 시도해 주세요.")
        }
        return
      }

      // 이메일 확인이 필요한 경우 (identities가 비어있지 않으면 신규 가입)
      if (data.user && data.user.identities && data.user.identities.length > 0) {
        if (data.session) {
          // 이메일 확인 없이 바로 로그인된 경우 → 메인으로 이동
          router.push("/")
        } else {
          // 이메일 확인이 필요한 경우 → 안내 메시지 표시
          setIsEmailSent(true)
        }
      } else {
        // identities가 비어있으면 이미 가입된 이메일
        setError("이미 가입된 이메일입니다. 로그인을 시도해 주세요.")
      }
    } catch (err) {
      console.error("[회원가입 실패]", err)
      setError("회원가입에 실패했습니다. 잠시 후 다시 시도해 주세요.")
    } finally {
      setIsLoading(false)
    }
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
            지금 시작하세요,
            <br />
            무료로 간편하게
          </h1>
          <p className="text-lg text-primary-foreground/80 leading-relaxed">
            30초면 가입 완료! 이메일 하나로
            <br />
            AI 할 일 관리의 모든 기능을 경험하세요.
          </p>

          {/* 가입 혜택 리스트 */}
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

      {/* 우측: 회원가입 폼 영역 */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        {/* 모바일 로고 (lg 미만에서만 표시) */}
        <div className="mb-8 flex items-center gap-2 lg:hidden">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <CheckCircle2Icon className="size-6" />
          </div>
          <span className="text-xl font-bold">AI Todo</span>
        </div>

        <Card className="w-full max-w-sm">
          {/* 이메일 확인 안내 화면 */}
          {isEmailSent ? (
            <>
              <CardHeader className="text-center">
                <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10">
                  <MailIcon className="size-6 text-primary" />
                </div>
                <CardTitle className="text-2xl">이메일을 확인해 주세요</CardTitle>
                <CardDescription>
                  <span className="font-medium text-foreground">{email}</span>
                  으로 인증 메일을 보냈습니다
                </CardDescription>
              </CardHeader>
              <CardContent className="text-center space-y-4">
                <p className="text-sm text-muted-foreground">
                  메일함에서 인증 링크를 클릭하면 가입이 완료됩니다.
                  <br />
                  메일이 보이지 않으면 스팸 폴더를 확인해 주세요.
                </p>
                <Button variant="outline" className="w-full" asChild>
                  <Link href="/login">로그인 페이지로 이동</Link>
                </Button>
              </CardContent>
            </>
          ) : (
            <>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">회원가입</CardTitle>
            <CardDescription>
              이메일과 비밀번호로 간편하게 시작하세요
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

              {/* 이름 입력 */}
              <div className="space-y-2">
                <Label htmlFor="name">이름</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="홍길동"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={isLoading}
                  autoComplete="name"
                  required
                />
              </div>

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
                    autoComplete="new-password"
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
                {password.length > 0 && password.length < 6 && (
                  <p className="text-xs text-muted-foreground">
                    비밀번호는 6자 이상이어야 합니다
                  </p>
                )}
              </div>

              {/* 비밀번호 확인 입력 */}
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">비밀번호 확인</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="비밀번호를 다시 입력해 주세요"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isLoading}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    className={cn(
                      "pr-10",
                      isPasswordMismatch &&
                        "border-destructive focus-visible:ring-destructive/50"
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? "비밀번호 확인 숨기기"
                        : "비밀번호 확인 보기"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOffIcon className="size-4" />
                    ) : (
                      <EyeIcon className="size-4" />
                    )}
                  </Button>
                </div>
                {isPasswordMismatch && (
                  <p className="text-xs text-destructive">
                    비밀번호가 일치하지 않습니다
                  </p>
                )}
              </div>

              {/* 회원가입 버튼 */}
              <Button
                type="submit"
                className="w-full"
                disabled={!isValid || isLoading}
              >
                {isLoading ? (
                  <Loader2Icon className="animate-spin" />
                ) : (
                  <UserPlusIcon />
                )}
                회원가입
              </Button>
            </form>
          </CardContent>

          <Separator />

          <CardFooter className="justify-center py-4">
            <p className="text-sm text-muted-foreground">
              이미 계정이 있으신가요?{" "}
              <Link
                href="/login"
                className="font-medium text-primary hover:underline"
              >
                로그인
              </Link>
            </p>
          </CardFooter>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}

export default SignupPage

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
