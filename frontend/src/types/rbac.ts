export interface TeacherScopeItem {
  department: string | null;
  grade: string | null;
  class_name: string | null;
}

export interface UserListItem {
  id: number;
  email: string;
  name: string | null;
  role: 'student' | 'teacher' | 'admin';
  is_active: boolean;
  account_status: 'active' | 'disabled' | 'pending';
  department: string | null;
  grade: string | null;
  class_name: string | null;
  created_at: string;
}

export interface UserPermissionUpdatePayload {
  role: 'student' | 'teacher' | 'admin';
  account_status?: 'active' | 'disabled' | 'pending';
  department?: string | null;
  grade?: string | null;
  class_name?: string | null;
  must_reset_password?: boolean;
  reason?: string;
  teacher_scopes?: TeacherScopeItem[];
}

export interface UserPermissionUpdateResponse {
  user: UserListItem;
  teacher_scopes: TeacherScopeItem[];
}

export interface StudentRiskRecord {
  user_id: number | null;
  name: string | null;
  email: string | null;
  department: string | null;
  grade: string | null;
  class_name: string | null;
  latest_score: number | null;
  latest_level: string | null;
  latest_completed_at: string | null;
  risk_bucket: 'high' | 'medium' | 'low' | 'unknown';
}

export interface RiskBandThresholds {
  high: string[];
  medium: string[];
  low: string[];
}

export interface RiskBandCounts {
  high: number;
  medium: number;
  low: number;
  unknown: number;
}

export interface CoverageMetrics {
  covered_students: number;
  total_students: number;
  coverage_rate: number;
}

export interface RbacAnalyticsSemantics {
  contract_version: string;
  student_status_record_rule: 'latest_valid_record';
  aggregation_window_rule: 'valid_assessment_completed_at_gte_now_minus_window_days';
  risk_counting_rule: 'count_each_student_once_by_latest_valid_record';
  coverage_rule: 'students_with_latest_valid_record_divided_by_total_students';
  risk_band_thresholds: RiskBandThresholds;
}

export interface DepartmentSummary {
  department: string;
  student_count: number;
  high_risk_count: number;
  medium_risk_count: number;
  low_risk_count: number;
  unknown_risk_count: number;
}

export interface CampusOverviewData {
  contract_version: string;
  semantics: RbacAnalyticsSemantics;
  window_days: number;
  total_students: number;
  total_teachers: number;
  total_assessments: number;
  high_risk_students: number;
  medium_risk_students: number;
  low_risk_students: number;
  unknown_risk_students: number;
  risk_band_counts: RiskBandCounts;
  coverage: CoverageMetrics;
  department_summaries: DepartmentSummary[];
  students: StudentRiskRecord[];
  detail_level: 'aggregate' | 'masked' | 'identified';
  detail_access_granted: boolean;
  minimum_group_size: number;
  retention_days: number;
}

export interface TeacherOverviewData {
  contract_version: string;
  semantics: RbacAnalyticsSemantics;
  window_days: number;
  scope_count: number;
  total_students: number;
  total_assessments: number;
  high_risk_students: number;
  medium_risk_students: number;
  low_risk_students: number;
  unknown_risk_students: number;
  risk_band_counts: RiskBandCounts;
  coverage: CoverageMetrics;
  students: StudentRiskRecord[];
  detail_level: 'aggregate' | 'masked' | 'identified';
  detail_access_granted: boolean;
  minimum_group_size: number;
  retention_days: number;
}

export interface AuditLogItem {
  id: number;
  actor_user_id: number | null;
  target_user_id: number | null;
  action: string;
  reason: string | null;
  before_state: string | null;
  after_state: string | null;
  created_at: string;
}
