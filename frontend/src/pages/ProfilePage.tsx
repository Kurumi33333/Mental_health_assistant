import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { User, Mail, Calendar, MessageSquare, ClipboardList } from 'lucide-react';
import { api, AssessmentHistory } from '@/services/api';
import { PageHeader, FadeIn, EmptyState, StatCard, InfoItem } from '@/components/common';

export default function ProfilePage() {
  const { user } = useAuth();
  const [conversationCount, setConversationCount] = useState(0);
  const [assessmentCount, setAssessmentCount] = useState(0);
  const [assessmentHistory, setAssessmentHistory] = useState<AssessmentHistory[]>([]);

  useEffect(() => {
    // 获取统计数据
    const fetchData = async () => {
      try {
        const [conversations, assessmentStats, historyData] = await Promise.all([
          api.getConversations(),
          api.getAssessmentStatistics(),
          api.getAssessmentResults(),
        ]);
        setConversationCount(conversations.length); // 使用会话列表长度作为统计
        setAssessmentCount(assessmentStats.total_assessments); // 假设统计数据中有 total_assessments 字段
        setAssessmentHistory(historyData);
      } catch (error) {
        console.error('获取数据失败:', error);
      }
    };
    fetchData();
  }, []);

  return (
    <MainLayout>
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-8">
          {/* 页面标题 */}
          <FadeIn>
            <PageHeader 
              title="个人中心" 
              description="查看您的个人信息和使用记录" 
            />
          </FadeIn>

          {/* 用户信息卡片 */}
          <FadeIn delay={75}>
            <Card className="mb-6 border border-border">
              <CardHeader>
                <CardTitle className="text-lg">个人信息</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <InfoItem icon={User} label="姓名" value={user?.name || '未设置'} />
                <InfoItem icon={Mail} label="邮箱" value={user?.email || '未知'} />
                <InfoItem icon={Calendar} label="注册时间" value={user?.created_at || '未知'} />
              </CardContent>
            </Card>
          </FadeIn>

          {/* 使用统计 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <FadeIn delay={150}>
              <StatCard
                icon={MessageSquare}
                title="对话统计"
                description="AI 咨询使用记录"
                value={conversationCount}
                subtitle="总对话次数"
              />
            </FadeIn>
            <FadeIn delay={200}>
              <StatCard
                icon={ClipboardList}
                title="测评统计"
                description="心理测评记录"
                value={assessmentCount}
                subtitle="完成测评次数"
              />
            </FadeIn>
          </div>

          {/* 测评历史 */}
          <FadeIn delay={300}>
            <Card className="border border-border">
              <CardHeader>
                <CardTitle className="text-lg">测评历史</CardTitle>
              </CardHeader>
              <CardContent>
                {assessmentHistory.length > 0 ? (
                  <div className="space-y-3">
                    {assessmentHistory.map((record) => (
                      <div key={record.id} className="flex items-center justify-between p-3 bg-muted/30 dark:bg-muted/10 rounded-2xl border border-border/50">
                        <div className="flex-1">
                          <div className="font-medium text-sm mb-1">{record.template_name}</div>
                          <div className="text-xs text-muted-foreground">
                            完成时间: {new Date(record.completed_at).toLocaleString('zh-CN')}
                          </div>
                        </div>
                        <div className="text-right ml-4">
                          <div className="text-lg font-bold text-primary">{record.total_score}</div>
                          <div className="text-xs text-muted-foreground">{record.result_level || '已评估'}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState 
                    icon={ClipboardList}
                    title="暂无测评记录" 
                    description="完成心理测评后记录将显示在这里"
                  />
                )}
              </CardContent>
            </Card>
          </FadeIn>

          {/* 操作按钮 */}
          <div className="mt-6 flex gap-4">
            <Button variant="outline" className="flex-1">编辑资料</Button>
            <Button variant="outline" className="flex-1">修改密码</Button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
