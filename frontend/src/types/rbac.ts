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
  user_id: number;
  name: string | null;
  email: string;
  department: string | null;
  grade: string | null;
  class_name: string | null;
  latest_score: number | null;
  latest_level: string | null;
  risk_bucket: 'high' | 'medium' | 'low' | 'unknown';
}

export interface DepartmentSummary {
  department: string;
  student_count: number;
  high_risk_count: number;
  medium_risk_count: number;
  low_risk_count: number;
}

export interface CampusOverviewData {
  total_students: number;
  total_teachers: number;
  total_assessments: number;
  high_risk_students: number;
  medium_risk_students: number;
  low_risk_students: number;
  department_summaries: DepartmentSummary[];
  students: StudentRiskRecord[];
}

export interface TeacherOverviewData {
  scope_count: number;
  total_students: number;
  high_risk_students: number;
  medium_risk_students: number;
  low_risk_students: number;
  students: StudentRiskRecord[];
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
