import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useForm, validators } from '@/hooks/useForm';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

interface AuthFormValues {
  email: string;
  password: string;
  name: string;
}

type AuthGlassInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className'>;

function AuthGlassInput(props: AuthGlassInputProps) {
  return (
    <div className="input-capsule-shell rounded-[var(--radius-pill)] transition-[box-shadow,transform] motion-duration-normal motion-ease-out focus-within:shadow-[var(--shadow-input-capsule-hover)] focus-within:-translate-y-[calc(var(--space-1)/2)]">
      <div className="glass-card glass-no-border rounded-[var(--radius-pill)] glass-pill-clip input-capsule">
        <input
          {...props}
          className="input-capsule-field text-token-body-sm"
        />
      </div>
    </div>
  );
}

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);

  const { login, register } = useAuth();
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
      } else {
        const pwErr = validators.password(values.password);
        if (pwErr) errors.password = pwErr;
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
      try {
        if (isLogin) {
          await login(formValues.email, formValues.password);
          toast.success('登录成功，欢迎回来！');
        } else {
          await register(formValues.email, formValues.password, formValues.name);
          toast.success('注册成功，已自动登录');
        }
        navigate('/chat');
      } catch (err: unknown) {
        console.error('认证错误:', err);
        const errorMessage = err instanceof Error ? err.message : String(err) || '操作失败';
        toast.error(errorMessage);
      }
    }
  });

  // 切换模式时重置表单
  useEffect(() => {
    reset();
  }, [isLogin, reset]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative bg-background">
      <Card className="w-full max-w-md glass-elevated relative z-10">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-semibold">
            {isLogin ? '欢迎回来' : '创建账号'}
          </CardTitle>
          <CardDescription className="text-token-body-sm">
            {isLogin ? '登录以继续使用 AI 心理咨询' : '注册开始您的心理健康之旅'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name" className="text-token-body-sm">姓名</Label>
                <AuthGlassInput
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
              <Label htmlFor="email" className="text-token-body-sm">邮箱</Label>
              <AuthGlassInput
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
              <Label htmlFor="password" className="text-token-body-sm">密码</Label>
              <AuthGlassInput
                id="password"
                name="password"
                type="password"
                placeholder="请输入密码（至少8位，包含字母和数字）"
                value={values.password}
                onChange={handleChange}
                minLength={8}
                required
              />
              {!isLogin && values.password && validators.password(values.password) && (
                <p className="text-token-meta text-muted-foreground">密码至少需要8个字符，且包含字母和数字</p>
              )}
            </div>

            <Button variant="cta" type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  处理中...
                </>
              ) : (
                isLogin ? '登录' : '注册'
              )}
            </Button>

            <div className="text-center text-token-body-sm text-muted-foreground">
              {isLogin ? '还没有账号？' : '已有账号？'}
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => {
                  setIsLogin(!isLogin);
                }}
                className="ml-1 h-auto px-0 py-0 font-medium"
              >
                {isLogin ? '立即注册' : '立即登录'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
