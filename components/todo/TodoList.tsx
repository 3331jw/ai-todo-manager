"use client"

import { InboxIcon } from "lucide-react"

import type { Todo } from "@/types/todo"
import { TodoCard } from "@/components/todo/TodoCard"
import { Skeleton } from "@/components/ui/skeleton"

/** TodoList 컴포넌트의 Props */
interface TodoListProps {
  /** 표시할 할 일 목록 */
  todos: Todo[]
  /** 데이터 로딩 중 여부 */
  isLoading?: boolean
  /** 에러 메시지 (에러 상태 표시) */
  error?: string | null
  /** 완료 상태 토글 핸들러 */
  onToggleComplete?: (id: string, completed: boolean) => void
  /** 수정 버튼 클릭 핸들러 */
  onEdit?: (todo: Todo) => void
  /** 삭제 버튼 클릭 핸들러 */
  onDelete?: (id: string) => void
}

/**
 * 할 일 목록을 로딩/에러/빈 상태와 함께 표시하는 컴포넌트
 * @description 로딩, 에러, 빈 상태에 따라 적절한 UI를 제공한다
 */
export const TodoList: React.FC<TodoListProps> = ({
  todos,
  isLoading = false,
  error = null,
  onToggleComplete,
  onEdit,
  onDelete,
}) => {
  /* ---------- 로딩 상태 ---------- */
  if (isLoading) {
    return (
      <div className="space-y-4" role="status" aria-label="할 일 불러오는 중">
        {Array.from({ length: 3 }).map((_, i) => (
          <TodoCardSkeleton key={i} />
        ))}
        <span className="sr-only">할 일을 불러오는 중...</span>
      </div>
    )
  }

  /* ---------- 에러 상태 ---------- */
  if (error) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 py-12 px-4 text-center"
        role="alert"
      >
        <div className="rounded-full bg-destructive/10 p-3">
          <span className="text-2xl">⚠️</span>
        </div>
        <p className="text-sm font-medium text-destructive">{error}</p>
        <p className="text-xs text-muted-foreground">
          잠시 후 다시 시도해 주세요
        </p>
      </div>
    )
  }

  /* ---------- 빈 상태 ---------- */
  if (todos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-16 px-4 text-center">
        <div className="rounded-full bg-muted p-4">
          <InboxIcon className="size-8 text-muted-foreground" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">
            아직 할 일이 없습니다
          </p>
          <p className="text-xs text-muted-foreground">
            새로운 할 일을 추가하거나 AI로 생성해 보세요
          </p>
        </div>
      </div>
    )
  }

  /* ---------- 할 일 목록 ---------- */
  return (
    <div className="space-y-3">
      {todos.map((todo) => (
        <TodoCard
          key={todo.id}
          todo={todo}
          onToggleComplete={onToggleComplete}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}

/**
 * TodoCard의 스켈레톤 UI 컴포넌트
 * @description 데이터 로딩 중 카드 형태의 플레이스홀더를 표시한다
 */
const TodoCardSkeleton: React.FC = () => {
  return (
    <div className="rounded-xl border p-6 space-y-4">
      {/* 제목 + 체크박스 영역 */}
      <div className="flex items-start gap-3">
        <Skeleton className="size-4 rounded-[4px] mt-0.5" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-full" />
        </div>
      </div>
      {/* 배지 영역 */}
      <div className="flex gap-2">
        <Skeleton className="h-5 w-12 rounded-full" />
        <Skeleton className="h-5 w-10 rounded-full" />
      </div>
      {/* 푸터 영역 */}
      <div className="flex gap-4">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-3 w-12" />
      </div>
    </div>
  )
}
