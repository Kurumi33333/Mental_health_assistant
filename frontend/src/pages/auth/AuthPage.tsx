import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useForm } from '@/hooks/useForm';
import { useToast } from '@/contexts/ToastContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AuroraBackground } from '@/components/ui/aurora-background';
import { Loader2 } from 'lucide-react';

interface AuthFormValues {
  email: string;
  password: string;
  name: string;
}

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [serverError, setServerError] = useState('');

  const { login, register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const { values, handleChange, handleSubmit, isSubmitting, reset } = useForm<AuthFormValues>({
    initialValues: { email: '', password: '', name: '' },
    validate: (values) => {
      const errors: Partial<Record<keyof AuthFormValues, string>> = {};
      
      if (!values.email) {
        errors.email = '邮箱不能为空';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
        errors.email = '邮箱格式不正确';
      }
      
      if (!values.password) {
        errors.password = '密码不能为空';
      } else if (values.password.length < 8) {
        errors.password = '密码至少需要8个字符';
      } else if (!/[A-Za-z]/.test(values.password)) {
        errors.password = '密码需包含字母';
      } else if (!/\d/.test(values.password)) {
        errors.password = '密码需包含数字';
      }
      
      if (!isLogin) {
        if (!values.name) {
          errors.name = '姓名不能为空';
        } else if (values.name.trim().length < 2) {
          errors.name = '姓名至少需要2个字符';
        }
      }
      
      return errors;
    },
    onSubmit: async (formValues) => {
      setServerError('');
      try {
        if (isLogin) {
          await login(formValues.email, formValues.password);
          addToast('登录成功，欢迎回来！', 'success');
        } else {
          await register(formValues.email, formValues.password, formValues.name);
          addToast('注册成功，已自动登录', 'success');
        }
        navigate('/chat');
      } catch (err: unknown) {
        console.error('认证错误:', err);
        const errorMessage = err instanceof Error ? err.message : String(err) || '操作失败';
        setServerError(errorMessage);
        addToast(errorMessage, 'error');
      }
    }
  });

  // 切换模式时重置表单
  useEffect(() => {
    reset();
  }, [isLogin, reset]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative">
      {/* Aurora 背景 */}
      <div className="absolute inset-0 z-0">
        <AuroraBackground className="bg-[#f0f4f2] dark:bg-[#0c0e12]" showRadialGradient={false}>
          <span />
        </AuroraBackground>
      </div>
      <Card className="w-full max-w-md glass-elevated relative z-10">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold">
            {isLogin ? '欢迎回来' : '创建账号'}
          </CardTitle>
          <CardDescription className="text-sm">
            {isLogin ? '登录以继续使用 AI 心理咨询' : '注册开始您的心理健康之旅'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm">姓名</Label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="请输入您的姓名"
                  value={values.name}
                  onChange={handleChange}
                  required
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm">邮箱</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="name@example.com"
                value={values.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm">密码</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="请输入密码（至少8位，包含字母和数字）"
                value={values.password}
                onChange={handleChange}
                minLength={8}
                required
              />
              {!isLogin && values.password && (values.password.length < 8 || !/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) && (
                <p className="text-xs text-muted-foreground">密码至少需要8个字符，且包含字母和数字</p>
              )}
            </div>

            {serverError && (
              <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg p-3">
                {serverError}
              </div>
            )}

            <Button variant="glow" type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  处理中...
                </>
              ) : (
                isLogin ? '登录' : '注册'
              )}
            </Button>

            <div className="text-center text-sm text-muted-foreground">
              {isLogin ? '还没有账号？' : '已有账号？'}
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setServerError('');
                }}
                className="ml-1 text-primary hover:underline font-medium"
              >
                {isLogin ? '立即注册' : '立即登录'}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
