import type { User, AuthResponse } from '@/types/auth';
import type {
  Conversation,
  Message,
  SendMessageRequest,
  StreamMessageEvent,
  StopMessageResponse,
  SuggestedQuestionsResponse,
} from '@/types/chat';
import type {
  AssessmentTemplateDetail,
  AssessmentSubmit,
  AssessmentResult,
  AssessmentHistory,
  AssessmentResultDetail,
  AssessmentStatistics,
} from '@/types/assessment';
import type {
  MoodCheckin,
  MoodCheckinCreate,
  MoodAnalyticsResponse,
  TeacherMoodHeatmapResponse,
} from '@/types/mood';
import type { AnalyticsData } from '@/types/analytics';
import type {
  UserListItem,
  UserPermissionUpdatePayload,
  UserPermissionUpdateResponse,
  CampusOverviewData,
  TeacherOverviewData,
  AuditLogItem,
  StudentRiskRecord,
  RbacAnalyticsSemantics,
} from '@/types/rbac';

export const DEMO_USER: User = {
  id: 1,
  email: 'demo@theoryu.me',
  name: '心理助手 Demo',
  role: 'admin',
  department: '计算机学院',
  grade: '2024',
  class_name: '计算机1242',
  is_active: true,
  account_status: 'active',
  must_reset_password: false,
  created_at: '2026-03-18T08:30:00.000Z',
};

export const DEMO_AUTH_RESPONSE: AuthResponse = {
  access_token: 'demo-mode-token',
  token_type: 'bearer',
};

type DemoRequestOptions = {
  method?: string;
  body?: unknown;
  params?: Record<string, string | number | undefined>;
};

const nowIso = () => new Date().toISOString();
const dateKey = (daysAgo: number) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().slice(0, 10);
};
const timestamp = (daysAgo: number, hour = 10) => `${dateKey(daysAgo)}T${String(hour).padStart(2, '0')}:00:00.000Z`;

let nextConversationId = 104;
let nextMessageId = 1008;
let nextMoodId = 30;
let nextAssessmentId = 506;

let conversations: Conversation[] = [
  { id: 103, user_id: 1, title: '最近总是睡不好怎么办', created_at: timestamp(1, 21), updated_at: timestamp(1, 21) },
  { id: 102, user_id: 1, title: '期末周压力有点大', created_at: timestamp(4, 16), updated_at: timestamp(4, 16) },
  { id: 101, user_id: 1, title: '如何缓解持续焦虑', created_at: timestamp(9, 12), updated_at: timestamp(9, 12) },
];

const messagesByConversation: Record<number, Message[]> = {
  103: [
    { id: 1001, conversation_id: 103, sender: 'user', content: '最近总是睡不好，脑子停不下来。', status: 'completed', created_at: timestamp(1, 21) },
    { id: 1002, conversation_id: 103, sender: 'assistant', content: '听起来你最近睡前仍然处在比较紧绷的状态。可以先不急着强迫自己“马上睡着”，试试把睡前 20 分钟留给低刺激活动，并把反复出现的想法简单写下来。\n\n如果这种情况已经持续较久，也可以一起看看最近的压力来源和作息变化。', status: 'completed', created_at: timestamp(1, 21) },
  ],
  102: [
    { id: 1003, conversation_id: 102, sender: 'user', content: '期末事情很多，感觉每天都在赶进度。', status: 'completed', created_at: timestamp(4, 16) },
    { id: 1004, conversation_id: 102, sender: 'assistant', content: '当任务同时堆在一起时，大脑很容易一直保持“还有事情没做完”的警觉。可以先把任务按“今天必须完成 / 可以推迟 / 可以放弃”分三层，只保留今天真正需要处理的 2–3 件事。', status: 'completed', created_at: timestamp(4, 16) },
  ],
  101: [
    { id: 1005, conversation_id: 101, sender: 'user', content: '有时候没有具体原因，但就是会焦虑。', status: 'completed', created_at: timestamp(9, 12) },
    { id: 1006, conversation_id: 101, sender: 'assistant', content: '没有明确原因的焦虑也很常见。比起马上寻找“为什么”，可以先观察它在身体上的表现，比如呼吸、肩颈、心跳，再用缓慢呼气把注意力带回当下。', status: 'completed', created_at: timestamp(9, 12) },
  ],
};

const templates: AssessmentTemplateDetail[] = [
  {
    id: 1,
    name: 'PHQ-9 抑郁情绪筛查',
    description: '过去两周内情绪与兴趣状态的简短自评。',
    category: '情绪',
    track: 'standard',
    total_questions: 9,
    is_active: true,
    created_at: '2026-01-10T00:00:00.000Z',
    questions: [
      '做事时提不起劲或没有兴趣',
      '感到心情低落、沮丧或绝望',
      '入睡困难、睡不安稳或睡眠过多',
      '感觉疲倦或没有活力',
      '食欲不振或吃得太多',
      '觉得自己很糟糕，或让自己/家人失望',
      '难以集中注意力',
      '动作或说话速度明显变慢，或比平时烦躁',
      '出现伤害自己的想法',
    ].map((question_text, index) => ({
      id: 100 + index,
      template_id: 1,
      question_number: index + 1,
      question_text,
      options: [
        { value: 0, label: '完全没有' },
        { value: 1, label: '有几天' },
        { value: 2, label: '一半以上时间' },
        { value: 3, label: '几乎每天' },
      ],
      created_at: '2026-01-10T00:00:00.000Z',
    })),
  },
  {
    id: 2,
    name: 'GAD-7 焦虑状态筛查',
    description: '快速了解近期紧张、担忧与焦虑体验。',
    category: '焦虑',
    track: 'quick',
    total_questions: 7,
    is_active: true,
    created_at: '2026-01-10T00:00:00.000Z',
    questions: [
      '感到紧张、焦虑或急切',
      '无法停止或控制担忧',
      '对各种事情担忧过多',
      '很难放松下来',
      '由于不安而难以静坐',
      '变得容易烦恼或急躁',
      '感到似乎会有可怕的事情发生',
    ].map((question_text, index) => ({
      id: 200 + index,
      template_id: 2,
      question_number: index + 1,
      question_text,
      options: [
        { value: 0, label: '完全没有' },
        { value: 1, label: '有几天' },
        { value: 2, label: '一半以上时间' },
        { value: 3, label: '几乎每天' },
      ],
      created_at: '2026-01-10T00:00:00.000Z',
    })),
  },
  {
    id: 3,
    name: '学习压力快速评估',
    description: '从负荷、节奏和恢复感受三个角度观察近期压力。',
    category: '压力',
    track: 'quick',
    total_questions: 5,
    is_active: true,
    created_at: '2026-01-10T00:00:00.000Z',
    questions: [
      '最近常觉得任务多到难以处理',
      '学习结束后仍很难真正放松',
      '容易因为进度落后而自责',
      '能够为自己安排稳定的休息',
      '遇到困难时能找到可执行的下一步',
    ].map((question_text, index) => ({
      id: 300 + index,
      template_id: 3,
      question_number: index + 1,
      question_text,
      options: [
        { value: 0, label: '从不' },
        { value: 1, label: '偶尔' },
        { value: 2, label: '经常' },
        { value: 3, label: '总是' },
      ],
      created_at: '2026-01-10T00:00:00.000Z',
    })),
  },
];

let assessmentHistory: AssessmentHistory[] = [
  { id: 505, template_id: 2, template_name: 'GAD-7 焦虑状态筛查', category: '焦虑', total_score: 7, result_level: '轻度', severity: 'mild', completed_at: timestamp(2, 19) },
  { id: 504, template_id: 1, template_name: 'PHQ-9 抑郁情绪筛查', category: '情绪', total_score: 5, result_level: '轻度', severity: 'mild', completed_at: timestamp(7, 20) },
  { id: 503, template_id: 3, template_name: '学习压力快速评估', category: '压力', total_score: 6, result_level: '中等', severity: 'moderate', completed_at: timestamp(14, 18) },
  { id: 502, template_id: 2, template_name: 'GAD-7 焦虑状态筛查', category: '焦虑', total_score: 4, result_level: '较低', severity: 'minimal', completed_at: timestamp(22, 14) },
  { id: 501, template_id: 1, template_name: 'PHQ-9 抑郁情绪筛查', category: '情绪', total_score: 3, result_level: '较低', severity: 'minimal', completed_at: timestamp(30, 11) },
];

let moodCheckins: MoodCheckin[] = [0, 1, 2, 4, 5, 6, 8].map((daysAgo, index) => ({
  id: 20 + index,
  user_id: 1,
  checkin_date: dateKey(daysAgo),
  mood_score: [4, 3, 4, 2, 3, 4, 3][index],
  energy_score: [4, 3, 3, 2, 3, 4, 3][index],
  stress_score: [2, 3, 2, 4, 3, 2, 3][index],
  note: index === 0 ? '今天状态比前几天轻松一些。' : null,
  created_at: timestamp(daysAgo, 20),
  updated_at: timestamp(daysAgo, 20),
}));

let demoUsers: UserListItem[] = [
  { id: 11, email: 'student01@example.edu', name: '张同学', role: 'student', is_active: true, account_status: 'active', department: '计算机学院', grade: '2024', class_name: '计算机1242', created_at: timestamp(90) },
  { id: 12, email: 'student02@example.edu', name: '李同学', role: 'student', is_active: true, account_status: 'active', department: '计算机学院', grade: '2024', class_name: '计算机1242', created_at: timestamp(82) },
  { id: 13, email: 'teacher01@example.edu', name: '王老师', role: 'teacher', is_active: true, account_status: 'active', department: '计算机学院', grade: '2024', class_name: null, created_at: timestamp(180) },
  { id: 14, email: 'student03@example.edu', name: '陈同学', role: 'student', is_active: true, account_status: 'active', department: '设计学院', grade: '2023', class_name: '视觉2301', created_at: timestamp(110) },
];

const demoStudents: StudentRiskRecord[] = [
  { user_id: 11, name: '张同学', email: 's***1@example.edu', department: '计算机学院', grade: '2024', class_name: '计算机1242', latest_score: 7, latest_level: '轻度', latest_completed_at: timestamp(2), risk_bucket: 'low' },
  { user_id: 12, name: '李同学', email: 's***2@example.edu', department: '计算机学院', grade: '2024', class_name: '计算机1242', latest_score: 15, latest_level: '中重度', latest_completed_at: timestamp(1), risk_bucket: 'high' },
  { user_id: 14, name: '陈同学', email: 's***3@example.edu', department: '设计学院', grade: '2023', class_name: '视觉2301', latest_score: 10, latest_level: '中度', latest_completed_at: timestamp(4), risk_bucket: 'medium' },
];

const semantics: RbacAnalyticsSemantics = {
  contract_version: 'demo-v1',
  student_status_record_rule: 'latest_valid_record',
  aggregation_window_rule: 'valid_assessment_completed_at_gte_now_minus_window_days',
  risk_counting_rule: 'count_each_student_once_by_latest_valid_record',
  coverage_rule: 'students_with_latest_valid_record_divided_by_total_students',
  risk_band_thresholds: {
    high: ['moderately_severe', 'severe'],
    medium: ['moderate'],
    low: ['minimal', 'mild'],
  },
};

const auditLogs: AuditLogItem[] = [
  { id: 3, actor_user_id: 1, target_user_id: 13, action: '更新教师授权范围', reason: '负责计算机学院 2024 级学生', before_state: null, after_state: null, created_at: timestamp(1, 9) },
  { id: 2, actor_user_id: 1, target_user_id: 12, action: '查看脱敏风险明细', reason: '辅导员跟进', before_state: null, after_state: null, created_at: timestamp(3, 15) },
  { id: 1, actor_user_id: 1, target_user_id: 11, action: '账号状态检查', reason: '常规审计', before_state: null, after_state: null, created_at: timestamp(7, 11) },
];

function getMoodAnalytics(): MoodAnalyticsResponse {
  const sorted = [...moodCheckins].sort((a, b) => a.checkin_date.localeCompare(b.checkin_date));
  const average = sorted.length ? sorted.reduce((sum, item) => sum + item.mood_score, 0) / sorted.length : 0;
  const latest = sorted.at(-1);
  return {
    overview: {
      total_count: sorted.length,
      average_score: Number(average.toFixed(1)),
      latest_score: latest?.mood_score ?? null,
      latest_date: latest?.checkin_date ?? null,
      current_streak_days: 3,
      frequency_per_week: 5.2,
    },
    trend_data: sorted.map((item) => ({
      date: item.checkin_date,
      score: item.mood_score,
      level: item.mood_score >= 4 ? '状态较好' : item.mood_score <= 2 ? '需要关注' : '平稳',
      template_name: '情绪打卡',
      category: '情绪',
      energy_score: item.energy_score,
      stress_score: item.stress_score,
    })),
    retention_days: 365,
    privacy_notice: 'Demo 数据仅用于界面展示，不代表真实用户心理状态。',
  };
}

function getAnalytics(): AnalyticsData {
  const trend_data = [
    { date: dateKey(30), score: 3, level: '较低', template_name: 'PHQ-9 抑郁情绪筛查', category: '情绪' },
    { date: dateKey(25), score: 4, level: '较低', template_name: 'GAD-7 焦虑状态筛查', category: '焦虑' },
    { date: dateKey(20), score: 6, level: '轻度', template_name: '学习压力快速评估', category: '压力' },
    { date: dateKey(14), score: 6, level: '中等', template_name: '学习压力快速评估', category: '压力' },
    { date: dateKey(10), score: 5, level: '轻度', template_name: 'PHQ-9 抑郁情绪筛查', category: '情绪' },
    { date: dateKey(7), score: 5, level: '轻度', template_name: 'PHQ-9 抑郁情绪筛查', category: '情绪' },
    { date: dateKey(2), score: 7, level: '轻度', template_name: 'GAD-7 焦虑状态筛查', category: '焦虑' },
  ];
  return {
    overview: {
      total_count: 7,
      average_score: 5.1,
      latest_score: 7,
      latest_date: dateKey(2),
      frequency_per_week: 1.6,
    },
    trend_data,
    unified_trend_data: trend_data.map((item, index) => ({
      date: item.date,
      score: [72, 69, 64, 61, 66, 70, 68][index],
      raw_count: 1,
      template_count: 1,
    })),
    unified_trend_meta: {
      index_name: '心理状态综合指数',
      index_range: '0-100',
      direction: 'higher_better',
      default_weight_standard: 1,
      default_weight_quick: 0.7,
      score_formula: 'Demo normalized index',
    },
    level_distribution: [
      { level: '较低', severity: 'minimal', count: 2, percentage: 28.6 },
      { level: '轻度', severity: 'mild', count: 4, percentage: 57.1 },
      { level: '中等', severity: 'moderate', count: 1, percentage: 14.3 },
    ],
    category_comparison: [
      { category: '情绪', template_name: 'PHQ-9', average_score: 4.3, count: 3, latest_score: 5 },
      { category: '焦虑', template_name: 'GAD-7', average_score: 5.5, count: 2, latest_score: 7 },
      { category: '压力', template_name: '学习压力', average_score: 6, count: 2, latest_score: 6 },
    ],
    retention_days: 365,
    privacy_notice: 'Demo 数据仅用于产品界面展示；真实系统遵循最小必要原则与数据留存策略。',
  };
}

function getCampusOverview(): CampusOverviewData {
  return {
    contract_version: 'demo-v1',
    semantics,
    window_days: 30,
    total_students: 286,
    total_teachers: 18,
    total_assessments: 412,
    high_risk_students: 12,
    medium_risk_students: 37,
    low_risk_students: 198,
    unknown_risk_students: 39,
    risk_band_counts: { high: 12, medium: 37, low: 198, unknown: 39 },
    coverage: { covered_students: 247, total_students: 286, coverage_rate: 0.864 },
    department_summaries: [
      { department: '计算机学院', student_count: 126, high_risk_count: 5, medium_risk_count: 16, low_risk_count: 91, unknown_risk_count: 14 },
      { department: '设计学院', student_count: 84, high_risk_count: 4, medium_risk_count: 11, low_risk_count: 58, unknown_risk_count: 11 },
      { department: '商学院', student_count: 76, high_risk_count: 3, medium_risk_count: 10, low_risk_count: 49, unknown_risk_count: 14 },
    ],
    students: [],
    detail_level: 'aggregate',
    detail_access_granted: false,
    minimum_group_size: 5,
    retention_days: 365,
  };
}

function getTeacherOverview(detailLevel: 'aggregate' | 'masked'): TeacherOverviewData {
  return {
    contract_version: 'demo-v1',
    semantics,
    window_days: 30,
    scope_count: 3,
    total_students: 92,
    total_assessments: 137,
    high_risk_students: 4,
    medium_risk_students: 13,
    low_risk_students: 63,
    unknown_risk_students: 12,
    risk_band_counts: { high: 4, medium: 13, low: 63, unknown: 12 },
    coverage: { covered_students: 80, total_students: 92, coverage_rate: 0.87 },
    students: detailLevel === 'masked' ? demoStudents.map((item) => ({ ...item, name: item.name?.slice(0, 1) + '同学', email: null })) : [],
    detail_level: detailLevel,
    detail_access_granted: detailLevel === 'masked',
    minimum_group_size: 5,
    retention_days: 365,
  };
}

function makeAssessmentResult(data: AssessmentSubmit): AssessmentResult {
  const template = templates.find((item) => item.id === data.template_id) ?? templates[0];
  const total_score = data.answers.reduce((sum, item) => sum + item.answer_value, 0);
  const result_level = total_score <= 4 ? '较低' : total_score <= 9 ? '轻度' : total_score <= 14 ? '中度' : '偏高';
  // 与 result_level 同门槛的归一化枚举（真实后端由 scoring_rules.levels 决定）。
  const severity = total_score <= 4 ? 'minimal' : total_score <= 9 ? 'mild' : total_score <= 14 ? 'moderate' : 'severe';
  return {
    id: nextAssessmentId++,
    user_id: DEMO_USER.id,
    template_id: template.id,
    template_name: template.name,
    category: template.category,
    total_score,
    result_level,
    severity,
    interpretation: '当前结果用于自我观察，不构成医学诊断。',
    recommendations: ['保持规律作息和稳定的日常节奏', '记录近期压力事件与情绪变化', '如持续影响学习生活，可主动寻求专业支持'],
    completed_at: nowIso(),
  };
}

export async function demoRequest<T>(path: string, options: DemoRequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';
  const body = options.body as Record<string, unknown> | undefined;

  if (path === '/auth/me') return { ...DEMO_USER } as T;
  if (path === '/auth/register') return { ...DEMO_USER, email: String(body?.email ?? DEMO_USER.email), name: String(body?.name ?? DEMO_USER.name) } as T;
  if (path === '/auth/change-password') return undefined as T;

  if (path === '/chat/conversations' && method === 'GET') return [...conversations] as T;
  if (path === '/chat/conversations' && method === 'POST') {
    const created: Conversation = {
      id: nextConversationId++,
      user_id: DEMO_USER.id,
      title: null,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    conversations = [created, ...conversations];
    messagesByConversation[created.id] = [];
    return created as T;
  }

  const conversationMatch = path.match(/^\/chat\/conversations\/(\d+)$/);
  if (conversationMatch && method === 'PATCH') {
    const id = Number(conversationMatch[1]);
    const title = String(body?.title ?? '新的对话');
    conversations = conversations.map((item) => item.id === id ? { ...item, title, updated_at: nowIso() } : item);
    return conversations.find((item) => item.id === id) as T;
  }
  if (conversationMatch && method === 'DELETE') {
    const id = Number(conversationMatch[1]);
    conversations = conversations.filter((item) => item.id !== id);
    delete messagesByConversation[id];
    return undefined as T;
  }

  const messageListMatch = path.match(/^\/chat\/conversations\/(\d+)\/messages$/);
  if (messageListMatch) return [...(messagesByConversation[Number(messageListMatch[1])] ?? [])] as T;

  if (path === '/chat/messages/blocking' && method === 'POST') {
    const request = options.body as unknown as SendMessageRequest;
    const conversation_id = request.conversation_id ?? conversations[0]?.id ?? 101;
    const reply: Message = {
      id: nextMessageId++,
      conversation_id,
      sender: 'assistant',
      content: '这是 Demo 模式的模拟回复。你可以继续体验聊天界面、会话切换和消息交互。',
      status: 'completed',
      created_at: nowIso(),
    };
    return reply as T;
  }
  if (/^\/chat\/messages\/[^/]+\/stop$/.test(path)) return { result: 'stopped' } as T;
  if (/^\/chat\/messages\/[^/]+\/suggested$/.test(path)) {
    return {
      result: 'success',
      data: ['最近怎样让自己放松一点？', '有什么简单的睡前练习？', '如何判断压力是不是太大了？'],
    } satisfies SuggestedQuestionsResponse as T;
  }

  if (path === '/assessments/templates') return templates.map(({ questions: _questions, ...template }) => template) as T;
  const templateMatch = path.match(/^\/assessments\/templates\/(\d+)$/);
  if (templateMatch) return (templates.find((item) => item.id === Number(templateMatch[1])) ?? templates[0]) as T;

  if (path === '/assessments/submit' && method === 'POST') {
    const result = makeAssessmentResult(options.body as AssessmentSubmit);
    assessmentHistory = [{
      id: result.id,
      template_id: result.template_id,
      template_name: result.template_name,
      category: result.category ?? null,
      total_score: result.total_score,
      result_level: result.result_level,
      severity: result.severity,
      completed_at: result.completed_at,
    }, ...assessmentHistory];
    return result as T;
  }
  if (path === '/assessments/results') return assessmentHistory as T;
  const resultMatch = path.match(/^\/assessments\/results\/(\d+)$/);
  if (resultMatch) {
    const history = assessmentHistory.find((item) => item.id === Number(resultMatch[1])) ?? assessmentHistory[0];
    const template = templates.find((item) => item.id === history.template_id) ?? templates[0];
    const detail: AssessmentResultDetail = {
      ...history,
      user_id: DEMO_USER.id,
      interpretation: '近期状态总体可控，可以继续观察睡眠、压力和情绪变化。',
      recommendations: ['维持规律作息', '为高压力任务预留恢复时间', '需要时主动联系可信任的人或专业支持'],
      answers: template.questions.slice(0, 5).map((question, index) => ({
        question_id: question.id,
        question_number: question.question_number,
        question_text: question.question_text,
        answer_value: index % 2,
        answer_label: index % 2 === 0 ? '完全没有' : '有几天',
      })),
    };
    return detail as T;
  }
  if (path === '/assessments/statistics') {
    const data: AssessmentStatistics = {
      total_assessments: assessmentHistory.length,
      by_category: { 情绪: 2, 焦虑: 2, 压力: 1 },
      latest_results: assessmentHistory.slice(0, 4).map((item) => ({
        template_name: item.template_name,
        total_score: item.total_score,
        result_level: item.result_level ?? '已评估',
        completed_at: item.completed_at,
      })),
    };
    return data as T;
  }
  if (path === '/assessments/analytics') return getAnalytics() as T;

  if (path === '/mood/checkins' && method === 'GET') return [...moodCheckins].sort((a, b) => b.checkin_date.localeCompare(a.checkin_date)) as T;
  if (path === '/mood/checkins' && method === 'POST') {
    const payload = options.body as MoodCheckinCreate;
    const existing = moodCheckins.find((item) => item.checkin_date === payload.checkin_date);
    const saved: MoodCheckin = existing
      ? { ...existing, ...payload, updated_at: nowIso() }
      : { ...payload, id: nextMoodId++, user_id: DEMO_USER.id, created_at: nowIso(), updated_at: nowIso() };
    moodCheckins = [saved, ...moodCheckins.filter((item) => item.checkin_date !== payload.checkin_date)];
    return saved as T;
  }
  if (path === '/mood/trend') return getMoodAnalytics() as T;
  if (path === '/mood/teacher/heatmap') {
    const base = getMoodAnalytics();
    const heatmap: TeacherMoodHeatmapResponse = {
      ...base,
      window_days: 30,
      scope_count: 3,
      total_students: 92,
      minimum_group_size: 5,
      detail_level: 'aggregate',
      detail_access_granted: false,
      department: null,
      grade: null,
      class_name: null,
      title: '班级情绪趋势',
      description: '演示环境中的聚合情绪数据',
    };
    return heatmap as T;
  }

  if (path === '/admin/users') return [...demoUsers] as T;
  const permissionMatch = path.match(/^\/admin\/users\/(\d+)\/permissions$/);
  if (permissionMatch && method === 'PATCH') {
    const id = Number(permissionMatch[1]);
    const payload = options.body as UserPermissionUpdatePayload;
    demoUsers = demoUsers.map((item) => item.id === id ? {
      ...item,
      role: payload.role,
      account_status: payload.account_status ?? item.account_status,
      department: payload.department ?? null,
      grade: payload.grade ?? null,
      class_name: payload.class_name ?? null,
    } : item);
    const response: UserPermissionUpdateResponse = {
      user: demoUsers.find((item) => item.id === id) ?? demoUsers[0],
      teacher_scopes: payload.teacher_scopes ?? [],
    };
    return response as T;
  }
  if (path === '/admin/overview') return getCampusOverview() as T;
  if (path === '/admin/audit-logs') return auditLogs as T;
  if (path === '/teacher/overview') {
    const level = options.params?.detail_level === 'masked' ? 'masked' : 'aggregate';
    return getTeacherOverview(level) as T;
  }

  throw new Error(`Demo mode has no mock for ${method} ${path}`);
}

export async function demoSendMessageStream(
  data: SendMessageRequest,
  onMessage: (event: StreamMessageEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const conversationId = data.conversation_id ?? conversations[0]?.id ?? 101;
  const conversation = conversations.find((item) => item.id === conversationId);
  const taskId = `demo-task-${Date.now()}`;
  const providerMessageId = `demo-message-${Date.now()}`;
  const title = data.message.length > 18 ? `${data.message.slice(0, 18)}…` : data.message;
  const response = '我先陪你把这件事拆小一点。Demo 模式不会连接真实 AI 或保存敏感数据，但这里会模拟真实的流式回复体验。你可以继续输入内容、切换会话，也可以浏览心理自测、情绪打卡和数据分析页面。';

  if (conversation && !conversation.title) {
    conversation.title = title || '新的对话';
    conversation.updated_at = nowIso();
    onMessage({ event: 'conversation_title', conversation_id: conversationId, title: conversation.title, task_id: taskId });
  }

  const chunks = response.match(/.{1,14}/g) ?? [response];
  for (const chunk of chunks) {
    if (signal?.aborted) {
      const error = new DOMException('Aborted', 'AbortError');
      throw error;
    }
    onMessage({ event: 'message', answer: chunk, task_id: taskId, message_id: providerMessageId });
    await new Promise((resolve) => setTimeout(resolve, 35));
  }

  onMessage({ event: 'message_end', task_id: taskId, message_id: providerMessageId });

  const userMessage: Message = {
    id: nextMessageId++,
    conversation_id: conversationId,
    sender: 'user',
    content: data.message,
    status: 'completed',
    created_at: nowIso(),
  };
  const assistantMessage: Message = {
    id: nextMessageId++,
    conversation_id: conversationId,
    sender: 'assistant',
    content: response,
    status: 'completed',
    created_at: nowIso(),
  };
  messagesByConversation[conversationId] = [...(messagesByConversation[conversationId] ?? []), userMessage, assistantMessage];

  // 与真实后端保持一致：流末尾下发本地消息 ID，
  // 供前端把乐观插入的临时消息 ID 对齐为真实 ID（见 ChatRuntimeProvider.remapMessageId）
  onMessage({
    event: 'message_ids',
    conversation_id: conversationId,
    user_message_id: userMessage.id,
    assistant_message_id: assistantMessage.id,
  });
}

export const DEMO_STOP_RESPONSE: StopMessageResponse = { result: 'stopped' };
