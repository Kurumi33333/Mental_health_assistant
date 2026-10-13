/** 情绪打卡域端点。 */
import type {
  MoodCheckinCreate,
  MoodCheckin,
  MoodAnalyticsResponse,
  TeacherMoodHeatmapResponse,
} from '@/types/mood';
import { http } from './client';

export const moodApi = {
  async upsertMoodCheckin(data: MoodCheckinCreate): Promise<MoodCheckin> {
    return http.request('/mood/checkins', {
      method: 'POST',
      body: data,
      errorMsg: '提交情绪打卡失败',
    });
  },

  async getMoodCheckins(params?: {
    start_date?: string;
    end_date?: string;
    limit?: number;
    offset?: number;
  }): Promise<MoodCheckin[]> {
    return http.request('/mood/checkins', {
      params,
      errorMsg: '获取情绪打卡列表失败',
    });
  },

  async getMoodTrend(days: number = 30): Promise<MoodAnalyticsResponse> {
    return http.request('/mood/trend', {
      params: { days },
      errorMsg: '获取情绪趋势失败',
    });
  },

  async getTeacherMoodHeatmap(params?: {
    days?: number;
    department?: string;
    grade?: string;
    class_name?: string;
  }): Promise<TeacherMoodHeatmapResponse> {
    return http.request('/mood/teacher/heatmap', {
      params,
      errorMsg: '获取班级情绪热力图失败',
    });
  },
};
