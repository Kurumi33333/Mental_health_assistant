import { useAuth } from '@/contexts/AuthContext';
import MainLayout from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { User, Mail, Calendar, MessageSquare, ClipboardList } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import { api } from '@/services/api';
import type { AssessmentHistory } from '@/services/api';
import { PageHeader, EmptyState, StatCard, InfoItem, PageEntrance, EntrancePart, GlassCard, LoadingState } from '@/components/common';
import { formatDate } from '@/lib/helpers';

export default function ProfilePage() {
  const { user } = useAuth();
  
  // 使用 useApi Hook 简化数据获取逻辑
  const { data, isLoading } = useApi(
    () => Promise.all([
      api.getConversations(),
      api.getAssessmentStatistics(),
      api.getAssessmentResults(),
    ]),
    {
      onError: (error) => {
        console.error('获取数据失败:', error);
      }
    }
  );

  // 解构数据
  const [conversations, assessmentStats, assessmentHistory] = data || [[], null, []];
  const conversationCount = conversations?.length || 0;
  const assessmentCount = assessmentStats?.total_assessments || 0;

  // 加载状态
  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex-1 overflow-auto scrollbar-hide">
          <div className="max-w-4xl mx-auto p-8">
            <LoadingState text="加载个人信息..." />
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="flex-1 overflow-auto scrollbar-hide">
        <div className="max-w-4xl mx-auto p-8">
          <PageEntrance>
            <PageHeader title="个人中心" description="查看您的个人信息和使用记录" />

            <div className="space-y-6">
              <EntrancePart delay={100}>
                <GlassCard title="个人信息" hover={false} className="mb-6">
                  <div className="space-y-4">
                    <InfoItem icon={User} label="姓名" value={user?.name || '未设置'} />
                    <InfoItem icon={Mail} label="邮箱" value={user?.email || '未知'} />
                    <InfoItem icon={Calendar} label="注册时间" value={user?.created_at || '未知'} />
                  </div>
                </GlassCard>
              </EntrancePart>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <EntrancePart delay={200}>
                  <StatCard
                    icon={MessageSquare}
                    title="对话统计"
                    description="AI 咨询使用记录"
                    value={conversationCount}
                    subtitle="总对话次数"
                  />
                </EntrancePart>
                <EntrancePart delay={300}>
                  <StatCard
                    icon={ClipboardList}
                    title="测评统计"
                    description="心理测评记录"
                    value={assessmentCount}
                    subtitle="完成测评次数"
                  />
                </EntrancePart>
              </div>

              <EntrancePart delay={400}>
                <GlassCard title="测评历史" hover={false}>
                  {assessmentHistory.length > 0 ? (
                    <div className="space-y-3">
                      {assessmentHistory.map((record) => (
                        <div key={record.id} className="flex items-center justify-between p-4 bg-black/[0.02] dark:bg-white/[0.02] hover:bg-black/[0.04] dark:hover:bg-white/[0.04] rounded-2xl border border-black/[0.05] dark:border-white/[0.05] transition-colors group">
                          <div className="flex-1">
                            <div className="font-semibold text-sm mb-1 group-hover:text-primary transition-colors">{record.template_name}</div>
                            <div className="text-[11px] text-muted-foreground/60 uppercase tracking-wider font-medium">
                              完成时间: {formatDate(record.completed_at, 'datetime')}
                            </div>
                          </div>
                          <div className="text-right ml-4">
                            <div className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">{record.total_score}</div>
                            <div className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{record.result_level || '已评估'}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState icon={ClipboardList} title="暂无测评记录" description="完成心理测评后记录将显示在这里" />
                  )}
                </GlassCard>
              </EntrancePart>

              <EntrancePart delay={500}>
                <div className="mt-8 flex gap-4">
                  <Button variant="outline" className="flex-1 rounded-xl py-6 border-black/[0.08] dark:border-white/[0.12] hover:bg-black/[0.02] dark:hover:bg-white/[0.05] transition-all">编辑资料</Button>
                  <Button variant="outline" className="flex-1 rounded-xl py-6 border-black/[0.08] dark:border-white/[0.12] hover:bg-black/[0.02] dark:hover:bg-white/[0.05] transition-all">修改密码</Button>
                </div>
              </EntrancePart>
            </div>
          </PageEntrance>
        </div>
      </div>
    </MainLayout>
  );
}
