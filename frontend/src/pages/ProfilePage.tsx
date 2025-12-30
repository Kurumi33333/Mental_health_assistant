import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { User, Mail, Calendar, MessageSquare, ClipboardList } from 'lucide-react';
import { api } from '@/services/api';
import type { AssessmentHistory } from '@/services/api';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isAnimating, setIsAnimating] = useState(false);
  const [conversationCount, setConversationCount] = useState(0);
  const [assessmentCount, setAssessmentCount] = useState(0);
  const [assessmentHistory, setAssessmentHistory] = useState<AssessmentHistory[]>([]);

  // 编辑资料对话框
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editLoading, setEditLoading] = useState(false);

  // 修改密码对话框
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsAnimating(true), 10);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [conversations, assessmentStats, historyData] = await Promise.all([
          api.getConversations(),
          api.getAssessmentStatistics(),
          api.getAssessmentResults(),
        ]);
        setConversationCount(conversations.length);
        setAssessmentCount(assessmentStats.total_assessments);
        setAssessmentHistory(historyData);
      } catch (error) {
        console.error('获取数据失败:', error);
      }
    };
    fetchData();
  }, []);

  const handleLogout = () => {
    if (window.confirm('确定要退出登录吗？')) {
      logout();
      navigate('/auth');
    }
  };

  const handleEditProfile = async () => {
    setEditLoading(true);
    try {
      await api.updateProfile({ name: editName });
      alert('资料更新成功！');
      setEditDialogOpen(false);
      window.location.reload(); // 刷新页面更新用户信息
    } catch (error) {
      alert(error instanceof Error ? error.message : '更新失败');
    } finally {
      setEditLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      alert('两次输入的密码不一致');
      return;
    }
    if (newPassword.length < 6) {
      alert('密码至少需要6个字符');
      return;
    }

    setPasswordLoading(true);
    try {
      await api.changePassword({ old_password: oldPassword, new_password: newPassword });
      alert('密码修改成功！');
      setPasswordDialogOpen(false);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      alert(error instanceof Error ? error.message : '修改失败');
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-8">
          <div className={`mb-8 transition-opacity duration-300 ${isAnimating ? 'opacity-100' : 'opacity-0'}`}>
            <h1 className="text-3xl font-bold mb-2">个人中心</h1>
            <p className="text-muted-foreground text-sm">查看您的个人信息和使用记录</p>
          </div>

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
                <div className="text-center text-muted-foreground py-12 text-sm">暂无测评记录</div>
              )}
            </CardContent>
          </Card>

          <div className="mt-6 flex gap-4">
            <Button variant="outline" className="flex-1" onClick={() => { setEditName(user?.name || ''); setEditDialogOpen(true); }}>
              编辑资料
            </Button>
            <Button variant="outline" className="flex-1" onClick={() => setPasswordDialogOpen(true)}>
              修改密码
            </Button>
            <Button variant="destructive" className="flex-1" onClick={handleLogout}>退出登录</Button>
          </div>
        </div>
      </div>

      {/* 编辑资料对话框 */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑资料</DialogTitle>
            <DialogDescription>修改您的个人信息</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">姓名</Label>
              <Input
                id="name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="请输入姓名"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>取消</Button>
            <Button onClick={handleEditProfile} disabled={editLoading}>
              {editLoading ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 修改密码对话框 */}
      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>修改密码</DialogTitle>
            <DialogDescription>请输入旧密码和新密码</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="old-password">旧密码</Label>
              <Input
                id="old-password"
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="请输入旧密码"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">新密码</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="请输入新密码（至少6位）"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">确认新密码</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="请再次输入新密码"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPasswordDialogOpen(false)}>取消</Button>
            <Button onClick={handleChangePassword} disabled={passwordLoading}>
              {passwordLoading ? '修改中...' : '确认修改'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
