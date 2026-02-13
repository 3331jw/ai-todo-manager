"use client"

import * as React from "react"
import { format } from "date-fns"
import { ko } from "date-fns/locale"
import { CalendarIcon, Loader2Icon, SparklesIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import type { Todo, TodoInput, Priority, Category } from "@/types/todo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Checkbox } from "@/components/ui/checkbox"

/** TodoForm 컴포넌트의 Props */
interface TodoFormProps {
  /** 수정 시 기존 할 일 데이터 (없으면 생성 모드) */
  initialData?: Todo
  /** 폼 제출 핸들러 */
  onSubmit: (data: TodoInput) => Promise<void>
  /** 취소 핸들러 */
  onCancel?: () => void
  /** 제출 중 여부 (외부에서 제어) */
  isSubmitting?: boolean
}

/** 카테고리 옵션 목록 */
const CATEGORY_OPTIONS: Category[] = ["업무", "개인", "학습"]

/** 우선순위 옵션 목록 */
const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: "high", label: "높음" },
  { value: "medium", label: "중간" },
  { value: "low", label: "낮음" },
]

/**
 * 할 일 추가 및 수정을 위한 폼 컴포넌트
 * @description initialData가 있으면 수정 모드, 없으면 생성 모드로 동작한다
 */
export const TodoForm: React.FC<TodoFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isSubmitting = false,
}) => {
  /** 수정 모드 여부 */
  const isEditMode = !!initialData

  /* ---------- AI 자연어 변환 ---------- */
  const [naturalInput, setNaturalInput] = React.useState("")
  const [isParsing, setIsParsing] = React.useState(false)
  const [parseError, setParseError] = React.useState<string | null>(null)

  /** AI로 자연어 → 구조화 데이터 변환 후 폼에 반영 */
  const handleParseNaturalLanguage = async () => {
    const trimmed = naturalInput.trim()
    if (!trimmed) return
    setIsParsing(true)
    setParseError(null)
    try {
      const res = await fetch("/api/parse-todo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      })
      const data = await res.json()
      if (!res.ok) {
        setParseError(data.error ?? "변환에 실패했습니다.")
        return
      }
      const validCategories: Category[] = ["업무", "개인", "학습"]
      const validPriorities: Priority[] = ["high", "medium", "low"]
      const categories = Array.isArray(data.category)
        ? (data.category as string[]).filter(
            (c): c is Category => (validCategories as readonly string[]).includes(c)
          )
        : []
      setTitle(data.title ?? "")
      setDescription(data.description ?? "")
      setDueDate(data.due_date ? new Date(data.due_date) : undefined)
      setPriority(validPriorities.includes(data.priority) ? data.priority : "medium")
      setSelectedCategories(categories.length > 0 ? categories : ["개인"])
      setNaturalInput("")
    } catch (err) {
      console.error("[AI 할 일 변환 실패]", err)
      setParseError("네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.")
    } finally {
      setIsParsing(false)
    }
  }

  /* ---------- 폼 상태 관리 ---------- */
  const [title, setTitle] = React.useState(initialData?.title ?? "")
  const [description, setDescription] = React.useState(
    initialData?.description ?? ""
  )
  const [dueDate, setDueDate] = React.useState<Date | undefined>(
    initialData?.due_date ? new Date(initialData.due_date) : undefined
  )
  const [priority, setPriority] = React.useState<Priority>(
    initialData?.priority ?? "medium"
  )
  const [selectedCategories, setSelectedCategories] = React.useState<
    Category[]
  >(initialData?.category ?? [])
  const [completed, setCompleted] = React.useState(
    initialData?.completed ?? false
  )

  /** 카테고리 토글 핸들러 */
  const handleCategoryToggle = (category: Category) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    )
  }

  /** 폼 유효성 검사 */
  const isValid = title.trim().length > 0 && dueDate && selectedCategories.length > 0

  /** 폼 제출 핸들러 */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!isValid || !dueDate) return

    const data: TodoInput = {
      title: title.trim(),
      description: description.trim(),
      due_date: dueDate.toISOString(),
      priority,
      category: selectedCategories,
      completed,
    }

    await onSubmit(data)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* AI 기반 할 일 생성 (추가 모드에서만) */}
      {!isEditMode && (
        <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
          <Label className="flex items-center gap-2 text-sm">
            <SparklesIcon className="size-4 text-primary" />
            자연어로 할 일 입력
          </Label>
          <Textarea
            placeholder="예: 내일 오후 3시까지 중요한 팀 회의 준비하기"
            value={naturalInput}
            onChange={(e) => {
              setNaturalInput(e.target.value)
              setParseError(null)
            }}
            disabled={isParsing || isSubmitting}
            rows={2}
            className="resize-none bg-background"
          />
          {parseError && (
            <p className="text-xs text-destructive">{parseError}</p>
          )}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={handleParseNaturalLanguage}
            disabled={!naturalInput.trim() || isParsing || isSubmitting}
          >
            {isParsing ? (
              <Loader2Icon className="animate-spin" />
            ) : (
              <SparklesIcon className="size-4" />
            )}
            AI로 변환
          </Button>
        </div>
      )}

      {/* 제목 입력 */}
      <div className="space-y-2">
        <Label htmlFor="title">
          제목 <span className="text-destructive">*</span>
        </Label>
        <Input
          id="title"
          placeholder="할 일 제목을 입력하세요"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={isSubmitting}
          required
        />
      </div>

      {/* 상세 설명 */}
      <div className="space-y-2">
        <Label htmlFor="description">상세 설명</Label>
        <Textarea
          id="description"
          placeholder="할 일에 대한 상세 설명을 입력하세요 (선택)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={isSubmitting}
          rows={3}
        />
      </div>

      {/* 마감일 선택 */}
      <div className="space-y-2">
        <Label>
          마감일 <span className="text-destructive">*</span>
        </Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-full justify-start text-left font-normal",
                !dueDate && "text-muted-foreground"
              )}
              disabled={isSubmitting}
            >
              <CalendarIcon className="size-4" />
              {dueDate
                ? format(dueDate, "yyyy년 MM월 dd일 (EEE)", { locale: ko })
                : "마감일을 선택하세요"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={dueDate}
              onSelect={setDueDate}
              locale={ko}
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* 우선순위 선택 */}
      <div className="space-y-2">
        <Label htmlFor="priority">우선순위</Label>
        <Select
          value={priority}
          onValueChange={(value) => setPriority(value as Priority)}
          disabled={isSubmitting}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="우선순위를 선택하세요" />
          </SelectTrigger>
          <SelectContent>
            {PRIORITY_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 카테고리 선택 (복수 선택 가능) */}
      <div className="space-y-2">
        <Label>
          카테고리 <span className="text-destructive">*</span>
        </Label>
        <div className="flex items-center gap-4">
          {CATEGORY_OPTIONS.map((category) => (
            <label
              key={category}
              className="flex items-center gap-2 cursor-pointer text-sm"
            >
              <Checkbox
                checked={selectedCategories.includes(category)}
                onCheckedChange={() => handleCategoryToggle(category)}
                disabled={isSubmitting}
              />
              {category}
            </label>
          ))}
        </div>
      </div>

      {/* 수정 모드에서만: 완료 여부 */}
      {isEditMode && (
        <div className="space-y-2">
          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <Checkbox
              checked={completed}
              onCheckedChange={(checked) => setCompleted(checked as boolean)}
              disabled={isSubmitting}
            />
            완료됨
          </label>
        </div>
      )}

      {/* 버튼 영역 */}
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            취소
          </Button>
        )}
        <Button type="submit" disabled={!isValid || isSubmitting}>
          {isSubmitting && <Loader2Icon className="animate-spin" />}
          {isEditMode ? "수정하기" : "추가하기"}
        </Button>
      </div>
    </form>
  )
}
