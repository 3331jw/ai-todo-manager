"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  ArrowDownUpIcon,
  CheckCircle2Icon,
  Loader2Icon,
  LogOutIcon,
  PlusIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"

import { useAuth } from "@/contexts/AuthContext"
import { createClient } from "@/lib/supabase/client"
import type { Todo, TodoInput, Priority } from "@/types/todo"
import { TodoForm } from "@/components/todo/TodoForm"
import { TodoList } from "@/components/todo/TodoList"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"

/* ================================================================
   정렬/필터 옵션 정의
   ================================================================ */

/** 상태 필터 옵션 */
type StatusFilter = "all" | "active" | "completed" | "overdue"

/** 정렬 기준 옵션 */
type SortBy = "created_date" | "due_date" | "priority" | "title"

/** 상태 필터 라벨 매핑 */
const STATUS_FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "active", label: "진행중" },
  { value: "completed", label: "완료" },
  { value: "overdue", label: "지연" },
]

/** 우선순위 필터 라벨 매핑 */
const PRIORITY_FILTER_OPTIONS: { value: Priority | "all"; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "high", label: "높음" },
  { value: "medium", label: "중간" },
  { value: "low", label: "낮음" },
]

/** 정렬 기준 라벨 매핑 */
const SORT_OPTIONS: { value: SortBy; label: string }[] = [
  { value: "created_date", label: "생성일순" },
  { value: "due_date", label: "마감일순" },
  { value: "priority", label: "우선순위순" },
  { value: "title", label: "제목순" },
]

/** 우선순위 정렬 가중치 */
const PRIORITY_WEIGHT: Record<Priority, number> = {
  high: 3,
  medium: 2,
  low: 1,
}

/* ================================================================
   메인 페이지 컴포넌트
   ================================================================ */

/**
 * AI Todo Manager 메인 페이지
 * @description 할 일 목록 표시, CRUD, 검색, 필터, 정렬 기능을 제공하는 대시보드
 */
const HomePage = () => {
  const router = useRouter()
  const { user, loading, signOut } = useAuth()
  const supabase = React.useMemo(() => createClient(), [])

  /* ---------- 상태 관리 ---------- */
  const [isLoggingOut, setIsLoggingOut] = React.useState(false)
  const [todos, setTodos] = React.useState<Todo[]>([])
  const [todosLoading, setTodosLoading] = React.useState(false)
  const [todosError, setTodosError] = React.useState<string | null>(null)
  const [isAddingTodo, setIsAddingTodo] = React.useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = React.useState<string | null>(null)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all")
  const [priorityFilter, setPriorityFilter] = React.useState<Priority | "all">("all")
  const [sortBy, setSortBy] = React.useState<SortBy>("created_date")
  const [editingTodo, setEditingTodo] = React.useState<Todo | null>(null)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [showMobileForm, setShowMobileForm] = React.useState(false)

  /* ---------- 인증: 미로그인 시 로그인 페이지로 리다이렉트 ---------- */

  React.useEffect(() => {
    if (loading) return
    if (!user) {
      router.replace("/login")
    }
  }, [loading, user, router])

  /* ---------- Supabase 할 일 목록 조회 ---------- */

  /** 로그인 사용자의 할 일 목록을 최신 순으로 다시 불러온다 */
  const loadTodos = React.useCallback(async () => {
    if (!user) return
    setTodosLoading(true)
    setTodosError(null)
    try {
      const { data, error } = await supabase
        .from("todos")
        .select("*")
        .eq("user_id", user.id)
        .order("created_date", { ascending: false })

      if (error) {
        console.error("[할 일 조회 실패]", error)
        if (error.message.includes("JWT") || error.code === "PGRST301") {
          setTodosError("인증이 만료되었습니다. 다시 로그인해 주세요.")
        } else {
          setTodosError("할 일을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.")
        }
        return
      }
      setTodos((data ?? []) as Todo[])
    } catch (err) {
      console.error("[할 일 조회 실패]", err)
      setTodosError("네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.")
    } finally {
      setTodosLoading(false)
    }
  }, [user, supabase])

  React.useEffect(() => {
    if (user) {
      loadTodos()
    }
  }, [user, loadTodos])

  /* ---------- 필터링 & 정렬 로직 ---------- */

  /** 검색(제목), 상태, 우선순위 필터를 적용한 후 정렬된 할 일 목록 */
  const filteredTodos = React.useMemo(() => {
    const now = new Date()

    return todos
      .filter((todo) => {
        // 검색 필터: 제목에 키워드가 포함된 항목만
        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase()
          if (!todo.title.toLowerCase().includes(query)) return false
        }

        // 상태 필터
        if (statusFilter === "active" && todo.completed) return false
        if (statusFilter === "completed" && !todo.completed) return false
        if (statusFilter === "overdue") {
          if (todo.completed || new Date(todo.due_date) >= now) return false
        }

        // 우선순위 필터
        if (priorityFilter !== "all" && todo.priority !== priorityFilter)
          return false

        return true
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "due_date":
            return (
              new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
            )
          case "priority":
            return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]
          case "title":
            return a.title.localeCompare(b.title, "ko")
          case "created_date":
          default:
            return (
              new Date(b.created_date).getTime() -
              new Date(a.created_date).getTime()
            )
        }
      })
  }, [todos, searchQuery, statusFilter, priorityFilter, sortBy])

  /* ---------- CRUD 핸들러 ---------- */

  /** 할 일 추가 핸들러 */
  const handleAddTodo = async (data: TodoInput) => {
    if (!user) return
    setIsAddingTodo(true)
    setTodosError(null)
    try {
      const { error } = await supabase.from("todos").insert({
        user_id: user.id,
        title: data.title,
        description: data.description ?? "",
        due_date: data.due_date,
        priority: data.priority,
        category: data.category,
        completed: data.completed,
      })

      if (error) throw error
      await loadTodos()
      setShowMobileForm(false)
    } catch (err) {
      console.error("[할 일 추가 실패]", err)
      const msg =
        (err as { message?: string })?.message?.includes("JWT") ||
        (err as { code?: string })?.code === "PGRST301"
          ? "인증이 만료되었습니다. 다시 로그인해 주세요."
          : "할 일을 추가하지 못했습니다. 잠시 후 다시 시도해 주세요."
      setTodosError(msg)
    } finally {
      setIsAddingTodo(false)
    }
  }

  /** 할 일 수정 핸들러 */
  const handleEditTodo = async (data: TodoInput) => {
    if (!user || !editingTodo) return
    setTodosError(null)
    try {
      const { error } = await supabase
        .from("todos")
        .update({
          title: data.title,
          description: data.description ?? "",
          due_date: data.due_date,
          priority: data.priority,
          category: data.category,
          completed: data.completed,
        })
        .eq("id", editingTodo.id)
        .eq("user_id", user.id)

      if (error) throw error
      await loadTodos()
      setEditingTodo(null)
      setIsDialogOpen(false)
    } catch (err) {
      console.error("[할 일 수정 실패]", err)
      const msg =
        (err as { message?: string })?.message?.includes("JWT") ||
        (err as { code?: string })?.code === "PGRST301"
          ? "인증이 만료되었습니다. 다시 로그인해 주세요."
          : "할 일을 수정하지 못했습니다. 잠시 후 다시 시도해 주세요."
      setTodosError(msg)
    }
  }

  /** 완료 상태 토글 핸들러 */
  const handleToggleComplete = async (id: string, completed: boolean) => {
    if (!user) return
    setTodosError(null)
    try {
      const { error } = await supabase
        .from("todos")
        .update({ completed })
        .eq("id", id)
        .eq("user_id", user.id)

      if (error) throw error
      await loadTodos()
    } catch (err) {
      console.error("[완료 상태 변경 실패]", err)
      const msg =
        (err as { message?: string })?.message?.includes("JWT") ||
        (err as { code?: string })?.code === "PGRST301"
          ? "인증이 만료되었습니다. 다시 로그인해 주세요."
          : "상태를 변경하지 못했습니다. 잠시 후 다시 시도해 주세요."
      setTodosError(msg)
    }
  }

  /** 삭제 확인 후 할 일 삭제 실행 */
  const handleConfirmDelete = async () => {
    if (!user || !deleteConfirmId) return
    setTodosError(null)
    try {
      const { error } = await supabase
        .from("todos")
        .delete()
        .eq("id", deleteConfirmId)
        .eq("user_id", user.id)

      if (error) throw error
      await loadTodos()
      setDeleteConfirmId(null)
    } catch (err) {
      console.error("[할 일 삭제 실패]", err)
      const msg =
        (err as { message?: string })?.message?.includes("JWT") ||
        (err as { code?: string })?.code === "PGRST301"
          ? "인증이 만료되었습니다. 다시 로그인해 주세요."
          : "할 일을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요."
      setTodosError(msg)
    }
  }

  /** 할 일 삭제 버튼 클릭: 확인창 표시 */
  const handleDelete = (id: string) => {
    setDeleteConfirmId(id)
  }

  /** 수정 다이얼로그 열기 */
  const handleEdit = (todo: Todo) => {
    setEditingTodo(todo)
    setIsDialogOpen(true)
  }

  /** 검색어 초기화 */
  const handleClearSearch = () => {
    setSearchQuery("")
  }

  /** 로그아웃 핸들러 */
  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await signOut()
      router.replace("/login")
    } catch (err) {
      console.error("[로그아웃 실패]", err)
      alert("로그아웃에 실패했습니다. 다시 시도해 주세요.")
    } finally {
      setIsLoggingOut(false)
    }
  }

  /** 활성 필터 개수 */
  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) + (priorityFilter !== "all" ? 1 : 0)

  /* ---------- 로딩 중이거나 미인증 시 렌더링 보류 ---------- */

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-muted-foreground text-sm">
          {loading ? "로딩 중..." : "로그인 페이지로 이동 중..."}
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* ============================================================
         헤더
         ============================================================ */}
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          {/* 로고 */}
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <CheckCircle2Icon className="size-5" />
            </div>
            <span className="text-lg font-bold">AI Todo</span>
          </div>

          {/* 사용자 정보 + 로그아웃 */}
          <div className="flex items-center gap-3">
            {user && (
              <span className="hidden text-sm text-muted-foreground sm:block">
                {user.displayName || user.email}
              </span>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? (
                <Loader2Icon className="animate-spin" />
              ) : (
                <LogOutIcon />
              )}
              <span className="hidden sm:inline">로그아웃</span>
            </Button>
          </div>
        </div>
      </header>

      {/* ============================================================
         메인 콘텐츠
         ============================================================ */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {/* ----------------------------------------------------------
           툴바: 검색 + 필터 + 정렬
           ---------------------------------------------------------- */}
        <div className="mb-6 space-y-3">
          {/* 첫 번째 줄: 검색 + 모바일 추가 버튼 */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="할 일 검색..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-9"
              />
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={handleClearSearch}
                  aria-label="검색어 지우기"
                >
                  <XIcon className="size-4" />
                </Button>
              )}
            </div>

            {/* 모바일 할 일 추가 버튼 */}
            <Button
              className="lg:hidden"
              size="sm"
              onClick={() => setShowMobileForm((prev) => !prev)}
            >
              <PlusIcon />
              <span className="hidden sm:inline">추가</span>
            </Button>
          </div>

          {/* 두 번째 줄: 필터 + 정렬 */}
          <div className="flex flex-wrap items-center gap-2">
            {/* 상태 필터 */}
            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as StatusFilter)}
            >
              <SelectTrigger size="sm">
                <SelectValue placeholder="상태" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTER_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* 우선순위 필터 */}
            <Select
              value={priorityFilter}
              onValueChange={(v) => setPriorityFilter(v as Priority | "all")}
            >
              <SelectTrigger size="sm">
                <SelectValue placeholder="우선순위" />
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_FILTER_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* 정렬 */}
            <Select
              value={sortBy}
              onValueChange={(v) => setSortBy(v as SortBy)}
            >
              <SelectTrigger size="sm">
                <ArrowDownUpIcon className="size-3.5" />
                <SelectValue placeholder="정렬" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* 활성 필터 카운트 */}
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="text-xs">
                필터 {activeFilterCount}개 적용
              </Badge>
            )}

            {/* 결과 개수 */}
            <span className="ml-auto text-xs text-muted-foreground">
              {filteredTodos.length}개의 할 일
            </span>
          </div>
        </div>

        <Separator className="mb-6" />

        {/* ----------------------------------------------------------
           본문: 폼 (좌측) + 목록 (우측)
           ---------------------------------------------------------- */}
        <div className="flex flex-col gap-6 lg:flex-row">
          {/* 좌측: 할 일 추가 폼 (데스크탑) */}
          <aside className="hidden w-full shrink-0 lg:block lg:w-[380px]">
            <div className="sticky top-20">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <PlusIcon className="size-4" />
                    새 할 일 추가
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <TodoForm
                    onSubmit={handleAddTodo}
                    isSubmitting={isAddingTodo}
                  />
                </CardContent>
              </Card>
            </div>
          </aside>

          {/* 모바일: 할 일 추가 폼 (접을 수 있음) */}
          {showMobileForm && (
            <div className="lg:hidden">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <PlusIcon className="size-4" />
                    새 할 일 추가
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <TodoForm
                    onSubmit={handleAddTodo}
                    onCancel={() => setShowMobileForm(false)}
                    isSubmitting={isAddingTodo}
                  />
                </CardContent>
              </Card>
            </div>
          )}

          {/* 우측: 할 일 목록 */}
          <section className="flex-1 min-w-0">
            <TodoList
              todos={filteredTodos}
              isLoading={todosLoading}
              error={todosError}
              onToggleComplete={handleToggleComplete}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </section>
        </div>
      </main>

      {/* ============================================================
         수정 다이얼로그
         ============================================================ */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>할 일 수정</DialogTitle>
          </DialogHeader>
          {editingTodo && (
            <TodoForm
              initialData={editingTodo}
              onSubmit={handleEditTodo}
              onCancel={() => {
                setEditingTodo(null)
                setIsDialogOpen(false)
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* ============================================================
         삭제 확인 다이얼로그
         ============================================================ */}
      <AlertDialog
        open={!!deleteConfirmId}
        onOpenChange={(open) => !open && setDeleteConfirmId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>할 일을 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              삭제한 할 일은 복구할 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button
                variant="destructive"
                onClick={() => void handleConfirmDelete()}
              >
                삭제
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default HomePage
