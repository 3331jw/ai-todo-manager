"use client"

import { format, isPast } from "date-fns"
import { ko } from "date-fns/locale"
import {
  CalendarIcon,
  CheckCircle2Icon,
  CircleIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import {
  type Todo,
  PRIORITY_CONFIG,
  CATEGORY_CONFIG,
} from "@/types/todo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardAction,
  CardDescription,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"

/** TodoCard 컴포넌트의 Props */
interface TodoCardProps {
  /** 표시할 할 일 데이터 */
  todo: Todo
  /** 완료 상태 토글 핸들러 */
  onToggleComplete?: (id: string, completed: boolean) => void
  /** 수정 버튼 클릭 핸들러 */
  onEdit?: (todo: Todo) => void
  /** 삭제 버튼 클릭 핸들러 */
  onDelete?: (id: string) => void
}

/**
 * 개별 할 일을 카드 형태로 표시하는 컴포넌트
 * @description 제목, 설명, 우선순위, 카테고리, 마감일, 완료 상태를 시각적으로 표현한다
 */
export const TodoCard: React.FC<TodoCardProps> = ({
  todo,
  onToggleComplete,
  onEdit,
  onDelete,
}) => {
  /** 마감일이 지났는지 여부 (미완료 상태에서만 표시) */
  const isOverdue = !todo.completed && isPast(new Date(todo.due_date))

  /** 우선순위 설정 */
  const priorityConfig = PRIORITY_CONFIG[todo.priority]

  return (
    <Card
      className={cn(
        "transition-all hover:shadow-md",
        todo.completed && "opacity-60",
        isOverdue && "border-red-300 dark:border-red-800"
      )}
    >
      <CardHeader>
        <div className="flex items-start gap-3">
          {/* 완료 체크박스 */}
          <Checkbox
            checked={todo.completed}
            onCheckedChange={(checked) =>
              onToggleComplete?.(todo.id, checked as boolean)
            }
            className="mt-0.5"
            aria-label={`${todo.title} 완료 표시`}
          />

          <div className="flex-1 space-y-1">
            {/* 할 일 제목 */}
            <CardTitle
              className={cn(
                "text-base",
                todo.completed && "line-through text-muted-foreground"
              )}
            >
              {todo.title}
            </CardTitle>

            {/* 상세 설명 */}
            {todo.description && (
              <CardDescription className="line-clamp-2">
                {todo.description}
              </CardDescription>
            )}
          </div>
        </div>

        {/* 수정/삭제 버튼 */}
        <CardAction>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => onEdit?.(todo)}
              aria-label="할 일 수정"
            >
              <PencilIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => onDelete?.(todo.id)}
              aria-label="할 일 삭제"
              className="text-destructive hover:text-destructive"
            >
              <Trash2Icon />
            </Button>
          </div>
        </CardAction>
      </CardHeader>

      <CardContent>
        {/* 배지 영역: 우선순위 + 카테고리 */}
        <div className="flex flex-wrap items-center gap-2">
          {/* 우선순위 배지 */}
          <Badge variant="outline" className={cn("text-xs", priorityConfig.className)}>
            {priorityConfig.label}
          </Badge>

          {/* 카테고리 배지 */}
          {todo.category.map((cat) => {
            const catConfig = CATEGORY_CONFIG[cat]
            return (
              <Badge
                key={cat}
                variant="outline"
                className={cn("text-xs", catConfig.className)}
              >
                {catConfig.label}
              </Badge>
            )
          })}
        </div>
      </CardContent>

      <CardFooter className="gap-4 text-xs text-muted-foreground">
        {/* 마감일 */}
        <div
          className={cn(
            "flex items-center gap-1",
            isOverdue && "text-red-600 dark:text-red-400 font-medium"
          )}
        >
          <CalendarIcon className="size-3" />
          <span>
            {isOverdue ? "지연 · " : "마감 "}
            {format(new Date(todo.due_date), "yyyy.MM.dd (EEE)", {
              locale: ko,
            })}
          </span>
        </div>

        {/* 완료 상태 */}
        <div className="flex items-center gap-1">
          {todo.completed ? (
            <>
              <CheckCircle2Icon className="size-3 text-primary" />
              <span className="text-primary">완료</span>
            </>
          ) : (
            <>
              <CircleIcon className="size-3" />
              <span>진행중</span>
            </>
          )}
        </div>
      </CardFooter>
    </Card>
  )
}
