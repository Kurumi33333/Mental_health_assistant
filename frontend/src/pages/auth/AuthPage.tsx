import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useForm, validators } from '@/hooks/useForm';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { StatefulButton } from '@/components/ui/stateful-button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PageEntrance, StateSwap } from '@/components/common';
import { ArrowLeft } from 'lucide-react';

interface AuthFormValues {
  email: string;
  password: string;
  name: string;
}

type AuthGlassInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className'>;

function AuthGlassInput(props: AuthGlassInputProps) {
  return (
    <div className="rounded-[var(--radius-pill)] transition-[box-shadow,transform] motion-duration-normal motion-ease-out focus-within:shadow-md focus-within:-translate-y-[calc(var(--space-1)/2)]">
      <div className="rounded-[var(--radius-pill)] border bg-background px-4 py-2 flex items-center gap-2">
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
    <div className="min-h-dvh flex items-center justify-center p-4 relative bg-background">
      {/* 返回落地页入口：登录页与落地页平级，必须给用户留退路，
          否则从落地页点「登录」进来后无路可退（无浏览器后退习惯的用户会卡死）。 */}
      <Link
        to="/landing"
        className="group absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] px-3 py-2 text-token-meta text-[color:var(--text-tertiary)] transition-[background-color,color] motion-duration-normal motion-ease-out hover:bg-[color:var(--surface-bg-hover)] hover:text-[color:var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--text-brand)]/40 sm:left-6 sm:top-6"
      >
        <ArrowLeft
          className="h-4 w-4 transition-transform motion-duration-normal motion-ease-out group-hover:-translate-x-0.5 motion-reduce:group-hover:translate-x-0"
          strokeWidth={1.75}
          aria-hidden
        />
        返回首页
      </Link>

      {/* 登录页是全站唯一不在 MainLayout 壳里的页面。PageEntrance 渲染的是 w-full
          块级容器，这里显式用 flex + justify-center 让它继续承担水平居中，
          否则 Card 会贴左。 */}
      <PageEntrance className="flex justify-center">
      <Card className="w-full max-w-md relative z-10 shadow-lg">
        <CardHeader className="space-y-1">
          <CardTitle className="text-token-title-page font-semibold">
            {isLogin ? '欢迎回来' : '创建账号'}
          </CardTitle>
          <CardDescription className="text-token-body-sm">
            {isLogin ? '登录以继续使用 AI 心理咨询' : '注册开始您的心理健康之旅'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 「姓名」字段只在注册态出现，登录/注册切换时走 StateSwap 淡入淡出而不是硬切。
                ⚠️ `empty:hidden` 是必需的，不是装饰：
                StateSwap 的容器 div **始终存在**，登录态下它是空的；而 form 用的是
                `space-y-4`（给「后面的兄弟」加 margin-top），这个空 div 会被算作一个子节点，
                于是邮箱字段白拿 16px 上边距、整张卡片被顶下去一截。
                容器为空时 `display:none` 就直接不参与布局了。
                `speed="fast"`：登录/注册是个高频轻量切换，不需要 220ms。 */}
            <StateSwap stateKey={isLogin ? 'auth-no-name' : 'auth-name'} speed="fast" className="empty:hidden">
              {!isLogin ? (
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
              ) : null}
            </StateSwap>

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

            <StatefulButton
              variant="cta"
              type="submit"
              className="w-full"
              status={isSubmitting ? 'loading' : 'idle'}
              loadingText="处理中…"
            >
              {isLogin ? '登录' : '注册'}
            </StatefulButton>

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
      </PageEntrance>
    </div>
  );
}
