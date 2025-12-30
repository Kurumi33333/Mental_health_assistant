import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { User, Mail, Calendar, MessageSquare, ClipboardList } from 'lucide-react';
import { api } from '@/services/api'; // 修复重复导入问题
import type { AssessmentHistory } from '@/services/api'; // 保留类型导入

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isAnimating, setIsAnimating] = useState(false);
  const [conversationCount, setConversationCount] = useState(0);
  const [assessmentCount, setAssessmentCount] = useState(0);
  const [assessmentHistory, setAssessmentHistory] = useState<AssessmentHistory[]>([]); // 修复类型定义

  useEffect(() => {
    const timer = setTimeout(() => setIsAnimating(true), 10);
    return () => clearTimeout(timer);
  }, []);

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

  // 登出按钮点击事件
  const handleLogout = () => {
    if (window.confirm('确定要退出登录吗？')) {
      logout();
      navigate('/auth'); // 跳转到登录页
    }
  };

  return (
    <MainLayout>
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-8">
          {/* 页面标题 */}
          <div className={`mb-8 transition-opacity duration-300 ${isAnimating ? 'opacity-100' : 'opacity-0'}`}>
            <h1 className="text-3xl font-bold mb-2">个人中心</h1>
            <p className="text-muted-foreground text-sm">
              查看您的个人信息和使用记录
            </p>
          </div>

          {/* 用户信息卡片 */}
          <Card className={`mb-6 border border-border transition-opacity duration-300 delay-75 ${isAnimating ? 'opacity-100' : 'opacity-0'}`}>
            <CardHeader>
              <CardTitle className="text-lg">个人信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <User className="w-5 h-5 text-muted-foreground" />
                <div>
                  <div className="text-xs text-muted-foreground mb-1">姓名</div>
                  <div className="font-medium">{user?.name || '未设置'}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-muted-foreground" />
                <div>
                  <div className="text-xs text-muted-foreground mb-1">邮箱</div>
                  <div className="font-medium">{user?.email || '未知'}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-muted-foreground" />
                <div>
                  <div className="text-xs text-muted-foreground mb-1">注册时间</div>
                  <div className="font-medium">{user?.created_at || '未知'}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 使用统计 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <Card className={`border border-border transition-opacity duration-300 delay-150 ${isAnimating ? 'opacity-100' : 'opacity-0'}`}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <MessageSquare className="w-5 h-5" />
                  对话统计
                </CardTitle>
                <CardDescription className="text-sm">AI 咨询使用记录</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-2 text-primary">{conversationCount}</div>
                <div className="text-sm text-muted-foreground">总对话次数</div>
              </CardContent>
            </Card>

            <Card className={`border border-border transition-opacity duration-300 delay-200 ${isAnimating ? 'opacity-100' : 'opacity-0'}`}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ClipboardList className="w-5 h-5" />
                  测评统计
                </CardTitle>
                <CardDescription className="text-sm">心理测评记录</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold mb-2 text-primary">{assessmentCount}</div>
                <div className="text-sm text-muted-foreground">完成测评次数</div>
              </CardContent>
            </Card>
          </div>

          {/* 测评历史 */}
          <Card className={`border border-border transition-opacity duration-300 delay-300 ${isAnimating ? 'opacity-100' : 'opacity-0'}`}>
            <CardHeader>
              <CardTitle className="text-lg">测评历史</CardTitle>
              <CardDescription className="text-sm">查看您的心理测评记录</CardDescription>
            </CardHeader>
            <CardContent>
              {assessmentHistory.length > 0 ? (
                <ul className="space-y-4">
                  {assessmentHistory.map((record, index) => (
                    <li key={index} className="text-sm text-muted-foreground">
                      {record.completed_at ? new Date(record.completed_at).toLocaleString('zh-CN') : '未知日期'}: {record.result_level || '未知结果'}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-center text-muted-foreground py-12 text-sm">
                  暂无测评记录
                </div>
              )}
            </CardContent>
          </Card>

          {/* 操作按钮 */}
          <div className="mt-6 flex gap-4">
            <Button variant="outline" className="flex-1">编辑资料</Button>
            <Button variant="outline" className="flex-1">修改密码</Button>
            <Button variant="destructive" className="flex-1" onClick={handleLogout}>退出登录</Button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
