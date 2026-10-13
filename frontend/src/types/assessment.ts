/**
 * 量表评估相关类型定义
 */

export interface AssessmentOption {
  value: number;
  label: string;
}

export interface AssessmentQuestion {
  id: number;
  template_id: number;
  question_number: number;
  question_text: string;
  options: AssessmentOption[];
  created_at: string;
}

export interface AssessmentTemplate {
  id: number;
  name: string;
  description: string | null;
  category: string | null;
  track: 'quick' | 'standard' | string;
  total_questions: number;
  is_active: boolean;
  created_at: string;
}

export interface ScoringLevel {
  range: [number, number];
  level: string;
  severity: string;
}

export interface ScoringRules {
  levels: ScoringLevel[];
}

export interface InterpretationEntry {
  description: string;
  recommendations: string[];
}

export interface InterpretationRules {
  [severity: string]: InterpretationEntry;
}

export interface AssessmentTemplateDetail extends AssessmentTemplate {
  questions: AssessmentQuestion[];
  scoring_rules?: ScoringRules;
  interpretation_rules?: InterpretationRules;
}

export interface UserAnswer {
  question_id: number;
  answer_value: number;
}

export interface AssessmentSubmit {
  template_id: number;
  answers: UserAnswer[];
}

export interface AssessmentResult {
  id: number;
  user_id: number;
  template_id: number;
  template_name: string;
  category?: string | null;
  total_score: number;
  result_level: string | null;
  /** 归一化严重度代码（minimal/mild/moderate/moderately_severe/severe），配色与风险分档用它 */
  severity: string | null;
  interpretation: string | null;
  recommendations: string[];
  completed_at: string;
}

export interface AssessmentResultDetail extends AssessmentResult {
  answers: Array<{
    question_id: number;
    question_number: number;
    question_text: string;
    answer_value: number;
    answer_label: string;
  }>;
}

export interface AssessmentHistory {
  id: number;
  template_id: number;
  template_name: string;
  category: string | null;
  total_score: number;
  result_level: string | null;
  /** 归一化严重度代码，配色用它（`result_level` 是各量表自定义文案，不能用来查配色表） */
  severity: string | null;
  completed_at: string;
}

export interface AssessmentStatistics {
  total_assessments: number;
  by_category: Record<string, number>;
  latest_results: Array<{
    template_name: string;
    total_score: number;
    result_level: string;
    completed_at: string;
  }>;
}
