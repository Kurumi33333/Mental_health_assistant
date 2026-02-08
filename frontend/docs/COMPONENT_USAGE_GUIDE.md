# 可复用组件使用指南

本指南介绍项目中创建的可复用组件及其使用方法。

## 目录
- [FadeIn - 淡入动画](#fadein---淡入动画)
- [PageHeader - 页面标题](#pageheader---页面标题)
- [LoadingState - 加载状态](#loadingstate---加载状态)
- [EmptyState - 空状态](#emptystate---空状态)
- [StatCard - 统计卡片](#statcard---统计卡片)
- [InfoItem - 信息展示项](#infoitem---信息展示项)

---

## FadeIn - 淡入动画

### 功能
为子元素添加淡入动画效果，替代手动管理动画状态。

### Props
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| children | ReactNode | - | 必需，要添加动画的内容 |
| delay | number | 0 | 可选，动画延迟时间(ms) |
| duration | number | 300 | 可选，动画持续时间(ms) |
| className | string | '' | 可选，额外的 CSS 类名 |

### 使用示例

```tsx
import { FadeIn } from '@/components/common';

// 基础使用
<FadeIn>
  <Card>内容</Card>
</FadeIn>

// 带延迟的动画
<FadeIn delay={150}>
  <Card>内容</Card>
</FadeIn>

// 自定义动画时长
<FadeIn delay={100} duration={500}>
  <Card>内容</Card>
</FadeIn>

// 多个元素依次出现
<FadeIn delay={0}>
  <Card>第一个</Card>
</FadeIn>
<FadeIn delay={75}>
  <Card>第二个</Card>
</FadeIn>
<FadeIn delay={150}>
  <Card>第三个</Card>
</FadeIn>
```

---

## PageHeader - 页面标题

### 功能
统一的页面标题组件，包含主标题、描述和可选的操作按钮。

### Props
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| title | string | - | 必需，页面标题 |
| description | string | undefined | 可选，页面描述 |
| action | ReactNode | undefined | 可选，右侧操作按钮 |
| className | string | '' | 可选，额外的 CSS 类名 |

### 使用示例

```tsx
import { PageHeader } from '@/components/common';
import { Button } from '@/components/ui/button';

// 仅标题
<PageHeader title="个人中心" />

// 标题 + 描述
<PageHeader 
  title="个人中心" 
  description="查看您的个人信息和使用记录" 
/>

// 标题 + 描述 + 操作按钮
<PageHeader 
  title="测评列表" 
  description="选择适合您的心理量表"
  action={
    <Button onClick={handleRefresh}>
      刷新
    </Button>
  }
/>
```

---

## LoadingState - 加载状态

### 功能
统一的加载中状态展示，包含旋转图标和文本。

### Props
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| text | string | '加载中...' | 可选，加载提示文本 |
| className | string | '' | 可选，额外的 CSS 类名 |

### 使用示例

```tsx
import { LoadingState } from '@/components/common';

// 默认文本
<LoadingState />

// 自定义文本
<LoadingState text="正在加载量表..." />

// 全屏居中显示
<div className="min-h-screen flex items-center justify-center">
  <LoadingState />
</div>

// 在条件渲染中使用
{isLoading ? (
  <LoadingState text="加载数据中..." />
) : (
  <DataContent />
)}
```

---

## EmptyState - 空状态

### 功能
统一的空状态展示，用于数据为空时的友好提示。

### Props
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| icon | LucideIcon | undefined | 可选，显示的图标组件 |
| title | string | '暂无数据' | 可选，主标题 |
| description | string | undefined | 可选，描述文本 |
| action | ReactNode | undefined | 可选，操作按钮 |
| className | string | '' | 可选，额外的 CSS 类名 |

### 使用示例

```tsx
import { EmptyState } from '@/components/common';
import { ClipboardList, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';

// 基础使用
<EmptyState />

// 带图标和标题
<EmptyState 
  icon={ClipboardList}
  title="暂无测评记录"
/>

// 完整配置
<EmptyState 
  icon={MessageSquare}
  title="还没有对话"
  description="点击下方按钮开始您的第一次 AI 咨询"
  action={
    <Button onClick={handleCreate}>
      开始对话
    </Button>
  }
/>

// 在列表中使用
{data.length > 0 ? (
  <List data={data} />
) : (
  <EmptyState 
    icon={ClipboardList}
    title="暂无数据" 
  />
)}
```

---

## StatCard - 统计卡片

### 功能
展示统计数据的卡片组件，包含图标、标题、描述和数值。

### Props
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| icon | LucideIcon | - | 必需，图标组件 |
| title | string | - | 必需，卡片标题 |
| description | string | - | 必需，描述文本 |
| value | number \| string | - | 必需，统计数值 |
| subtitle | string | - | 必需，数值下方的说明 |
| className | string | '' | 可选，额外的 CSS 类名 |

### 使用示例

```tsx
import { StatCard } from '@/components/common';
import { MessageSquare, ClipboardList, TrendingUp } from 'lucide-react';

// 基础使用
<StatCard
  icon={MessageSquare}
  title="对话统计"
  description="AI 咨询使用记录"
  value={42}
  subtitle="总对话次数"
/>

// 字符串值
<StatCard
  icon={TrendingUp}
  title="本周活跃度"
  description="相比上周"
  value="+25%"
  subtitle="增长率"
/>

// 网格布局
<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
  <StatCard
    icon={MessageSquare}
    title="对话"
    description="AI 咨询"
    value={conversations}
    subtitle="总次数"
  />
  <StatCard
    icon={ClipboardList}
    title="测评"
    description="心理测评"
    value={assessments}
    subtitle="完成次数"
  />
  <StatCard
    icon={TrendingUp}
    title="活跃"
    description="本周使用"
    value={weeklyActive}
    subtitle="天数"
  />
</div>
```

---

## InfoItem - 信息展示项

### 功能
展示单条信息的组件，包含图标、标签和值。

### Props
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| icon | LucideIcon | - | 必需，图标组件 |
| label | string | - | 必需，信息标签 |
| value | string | - | 必需，信息值 |
| className | string | '' | 可选，额外的 CSS 类名 |

### 使用示例

```tsx
import { InfoItem } from '@/components/common';
import { User, Mail, Calendar, Phone } from 'lucide-react';

// 基础使用
<InfoItem 
  icon={User} 
  label="姓名" 
  value="张三" 
/>

// 多个信息项列表
<div className="space-y-4">
  <InfoItem icon={User} label="姓名" value={user.name} />
  <InfoItem icon={Mail} label="邮箱" value={user.email} />
  <InfoItem icon={Calendar} label="注册时间" value={user.created_at} />
  <InfoItem icon={Phone} label="电话" value={user.phone || '未设置'} />
</div>

// 在卡片中使用
<Card>
  <CardHeader>
    <CardTitle>个人信息</CardTitle>
  </CardHeader>
  <CardContent className="space-y-4">
    <InfoItem icon={User} label="姓名" value={user?.name || '未设置'} />
    <InfoItem icon={Mail} label="邮箱" value={user?.email || '未知'} />
  </CardContent>
</Card>
```

---

## 组合使用示例

### 完整的页面结构

```tsx
import { 
  PageHeader, 
  FadeIn, 
  LoadingState, 
  EmptyState, 
  StatCard, 
  InfoItem 
} from '@/components/common';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageSquare, User, Mail } from 'lucide-react';

function MyPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState([]);

  if (isLoading) {
    return <LoadingState text="加载数据中..." />;
  }

  return (
    <div className="max-w-4xl mx-auto p-8">
      {/* 页面标题 */}
      <FadeIn>
        <PageHeader 
          title="我的页面" 
          description="页面描述信息" 
        />
      </FadeIn>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        <FadeIn delay={75}>
          <StatCard
            icon={MessageSquare}
            title="统计一"
            description="描述"
            value={42}
            subtitle="单位"
          />
        </FadeIn>
        <FadeIn delay={150}>
          <StatCard
            icon={MessageSquare}
            title="统计二"
            description="描述"
            value={88}
            subtitle="单位"
          />
        </FadeIn>
      </div>

      {/* 信息卡片 */}
      <FadeIn delay={225}>
        <Card>
          <CardHeader>
            <CardTitle>详细信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <InfoItem icon={User} label="用户名" value="张三" />
            <InfoItem icon={Mail} label="邮箱" value="zhangsan@example.com" />
          </CardContent>
        </Card>
      </FadeIn>

      {/* 数据列表 */}
      <FadeIn delay={300}>
        <Card>
          <CardHeader>
            <CardTitle>数据列表</CardTitle>
          </CardHeader>
          <CardContent>
            {data.length > 0 ? (
              <div>数据内容</div>
            ) : (
              <EmptyState 
                title="暂无数据"
                description="数据将在这里显示"
              />
            )}
          </CardContent>
        </Card>
      </FadeIn>
    </div>
  );
}
```

---

## 最佳实践

### 1. 动画延迟
为多个元素添加渐进式动画效果：
```tsx
<FadeIn delay={0}><Component1 /></FadeIn>
<FadeIn delay={75}><Component2 /></FadeIn>
<FadeIn delay={150}><Component3 /></FadeIn>
```

### 2. 空状态提示
总是为空列表提供友好的空状态：
```tsx
{items.length > 0 ? (
  <List items={items} />
) : (
  <EmptyState 
    icon={Icon}
    title="暂无内容"
    description="内容将在这里显示"
  />
)}
```

### 3. 统一的加载状态
使用 LoadingState 替代简单的"加载中..."文本：
```tsx
// ❌ 不推荐
{isLoading && <div>加载中...</div>}

// ✅ 推荐
{isLoading && <LoadingState />}
```

### 4. 页面标题一致性
所有页面使用 PageHeader 组件：
```tsx
// ✅ 推荐
<PageHeader title="页面标题" description="描述" />

// ❌ 不推荐
<div>
  <h1>页面标题</h1>
  <p>描述</p>
</div>
```

---

## 注意事项

1. **导入路径**: 所有组件从 `@/components/common` 统一导入
2. **类型安全**: 使用 TypeScript，确保 props 类型正确
3. **样式一致**: 不要覆盖组件的核心样式，使用 className 添加额外样式
4. **响应式**: 组件已考虑响应式设计，注意在父容器中的使用

---

## 反馈与改进

如果您发现组件有任何问题或有改进建议，欢迎：
1. 在团队会议中提出
2. 提交 Issue 描述问题
3. 直接修改并提交 PR

让我们一起维护和改进这些可复用组件！
