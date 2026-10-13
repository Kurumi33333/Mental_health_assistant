/** 量表与测评分析域端点。 */
import type {
  AssessmentTemplate,
  AssessmentTemplateDetail,
  AssessmentSubmit,
  AssessmentResult,
  AssessmentHistory,
  AssessmentResultDetail,
  AssessmentStatistics,
} from '@/types/assessment';
import type { AnalyticsData } from '@/types/analytics';
import { http } from './client';

export const assessmentApi = {
  async getAssessmentTemplates(category?: string, track?: string): Promise<AssessmentTemplate[]> {
    return http.request('/assessments/templates', {
      params: { category, track },
      errorMsg: '获取量表列表失败',
    });
  },

  async getAssessmentTemplateDetail(templateId: number): Promise<AssessmentTemplateDetail> {
    return http.request(`/assessments/templates/${templateId}`, {
      errorMsg: '获取量表详情失败',
    });
  },

  async submitAssessment(data: AssessmentSubmit): Promise<AssessmentResult> {
    return http.request('/assessments/submit', {
      method: 'POST', body: data, errorMsg: '提交测评失败',
    });
  },

  async getAssessmentResults(
    templateId?: number,
    limit: number = 10,
    offset: number = 0
  ): Promise<AssessmentHistory[]> {
    return http.request('/assessments/results', {
      params: {
        template_id: templateId !== undefined ? templateId : undefined,
        limit,
        offset,
      },
      errorMsg: '获取测评历史失败',
    });
  },

  async getAssessmentResultDetail(resultId: number): Promise<AssessmentResultDetail> {
    return http.request(`/assessments/results/${resultId}`, {
      errorMsg: '获取测评详情失败',
    });
  },

  async getAssessmentStatistics(): Promise<AssessmentStatistics> {
    return http.request('/assessments/statistics', {
      errorMsg: '获取测评统计失败',
    });
  },

  async getAnalyticsData(days: number = 0, category?: string): Promise<AnalyticsData> {
    return http.request('/assessments/analytics', {
      params: { days, category },
      errorMsg: '获取分析数据失败',
    });
  },
};
