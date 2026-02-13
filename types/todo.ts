/** 할 일의 우선순위를 나타내는 타입 */
export type Priority = "high" | "medium" | "low"

/** 할 일의 카테고리를 나타내는 타입 */
export type Category = "업무" | "개인" | "학습"

/**
 * 할 일(Todo) 데이터의 전체 구조를 정의하는 인터페이스
 * @description Supabase todos 테이블과 1:1 매핑된다
 */
export interface Todo {
  /** 고유 식별자 (UUID) */
  id: string
  /** 사용자 ID (FK → users.id) */
  user_id: string
  /** 할 일 제목 */
  title: string
  /** 상세 설명 */
  description: string
  /** 생성일 */
  created_date: string
  /** 마감일 */
  due_date: string
  /** 우선순위: high / medium / low */
  priority: Priority
  /** 카테고리 목록: 업무 / 개인 / 학습 */
  category: Category[]
  /** 완료 여부 */
  completed: boolean
}

/**
 * 할 일 생성/수정 시 사용하는 입력 타입
 * @description id, user_id, created_date는 서버에서 자동 생성되므로 제외
 */
export type TodoInput = Omit<Todo, "id" | "user_id" | "created_date">

/**
 * 우선순위별 라벨과 스타일 정보
 * @description UI에서 우선순위를 시각적으로 구분할 때 사용
 */
export const PRIORITY_CONFIG: Record<
  Priority,
  { label: string; className: string }
> = {
  high: { label: "높음", className: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400" },
  medium: { label: "중간", className: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400" },
  low: { label: "낮음", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400" },
}

/**
 * 카테고리별 라벨과 스타일 정보
 * @description UI에서 카테고리를 시각적으로 구분할 때 사용
 */
export const CATEGORY_CONFIG: Record<
  Category,
  { label: string; className: string }
> = {
  "업무": { label: "업무", className: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400" },
  "개인": { label: "개인", className: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-400" },
  "학습": { label: "학습", className: "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-400" },
}
