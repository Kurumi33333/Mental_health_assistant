/**
 * API facade —— 对外唯一入口，**保持与拆分前 `api` 完全一致的调用面**（30 个方法同名同签名）。
 *
 * 拆分结构：
 *   ./client.ts      传输层：基址 / 鉴权头 / `request` / 响应校验
 *   ./auth.ts        认证
 *   ./chat.ts        会话与消息（含 SSE 流式发送）
 *   ./assessment.ts  量表与测评分析
 *   ./mood.ts        情绪打卡
 *   ./admin.ts       管理员与教师权限
 *
 * 消费方继续 `import { api } from '@/services/api'`；
 * 类型请从 `@/types/*` 取（不要再从本模块取类型）。
 */
import { authApi } from './auth';
import { chatApi } from './chat';
import { assessmentApi } from './assessment';
import { moodApi } from './mood';
import { adminApi } from './admin';

export const api = {
  ...authApi,
  ...chatApi,
  ...assessmentApi,
  ...moodApi,
  ...adminApi,
};
