# 🎯 新工具和 Hook 快速使用指南

> 本指南帮助开发者快速了解和使用本次优化引入的新工具和Hook

---

## 1️⃣ 前端 API 错误处理 - `src/lib/api-error.ts`

### 什么时候使用？
当你在 API 调用中需要处理错误响应时。

### 核心功能

#### `validateResponse<T>(response, defaultMessage)`
验证API响应并自动处理错误。

```typescript
// ✅ 推荐用法
import { validateResponse } from '@/lib/api-error';

async function loginUser(email: string, password: string) {
  const response = await fetch('/api/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  
  // 一行代码搞定：验证响应、提取错误、抛出异常
  return validateResponse<AuthResponse>(response, '登录失败');
}
```

#### `extractErrorMessage(response, defaultMessage)`
只提取错误信息，不抛出异常。

```typescript
import { extractErrorMessage } from '@/lib/api-error';

async function submitData(data: any) {
  const response = await fetch('/api/data', { method: 'POST', body: JSON.stringify(data) });
  
  const errorMsg = await extractErrorMessage(response, '提交失败');
  console.log('错误信息:', errorMsg); // 不会抛出异常
}
```

### 对比示例

```typescript
// ❌ 旧方式（重复20+次）
const response = await fetch('/api/users');
if (!response.ok) {
  const error = await response.json();
  throw new Error(error.detail || '获取用户失败');
}
return response.json();

// ✅ 新方式
const response = await fetch('/api/users');
return validateResponse<User[]>(response, '获取用户失败');
```

---

## 2️⃣ 编辑/删除状态管理 - `src/hooks/useEditState.ts`

### 什么时候使用？
当你的组件有编辑和删除的功能，需要管理多个相关的状态时。

### 核心API

```typescript
import { useEditState } from '@/hooks/useEditState';

const {
  isEditing,      // 是否在编辑模式
  isDeleting,     // 是否在删除确认
  editValue,      // 编辑框中的值
  isSaving,       // 是否正在保存
  startEdit,      // 开始编辑
  saveEdit,       // 保存编辑
  cancelEdit,     // 取消编辑
  startDelete,    // 开始删除（显示确认对话框）
  confirmDelete,  // 确认删除
  cancelDelete,   // 取消删除
  setEditValue,   // 手动设置编辑值
  handleKeyDown,  // Enter保存，Escape取消
} = useEditState<string>({
  initialValue: 'current value',
  onSave: async (newValue) => { /* 保存逻辑 */ },
  onDelete: async () => { /* 删除逻辑 */ },
  validate: (value) => value.trim().length > 0, // 验证函数（可选）
});
```

### 完整示例

```typescript
import { useEditState } from '@/hooks';

export function ChatItem({ id, title, onRename, onDelete }) {
  const { isEditing, editValue, startEdit, saveEdit, cancelEdit, ... } = useEditState({
    initialValue: title,
    onSave: async (newValue) => {
      await onRename(id, newValue);
    },
    onDelete: async () => {
      await onDelete(id);
    },
    validate: (value) => value.trim().length > 0,
  });

  return (
    <div>
      {isEditing ? (
        <input
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
        />
      ) : (
        <span onClick={startEdit}>{editValue}</span>
      )}
      
      <button onClick={saveEdit} disabled={isSaving}>保存</button>
      <button onClick={cancelEdit}>取消</button>
      <button onClick={startDelete}>删除</button>
    </div>
  );
}
```

### 对比示例

```typescript
// ❌ 旧方式（ChatItem.tsx 之前）
const [isEditing, setIsEditing] = useState(false);
const [editTitle, setEditTitle] = useState(title);
const [isConfirmOpen, setConfirmOpen] = useState(false);
const [isSaving, setIsSaving] = useState(false);

const handleSaveEdit = async () => {
  setIsSaving(true);
  try {
    await onRename(id, editTitle);
    setIsEditing(false);
  } finally {
    setIsSaving(false);
  }
};
// ... 6个handler函数

// ✅ 新方式
const { isEditing, editValue, saveEdit, startEdit, ... } = useEditState({
  initialValue: title,
  onSave: (newValue) => onRename(id, newValue),
});
```

---

## 3️⃣ 表单管理 - `src/hooks/useForm.ts` (已有)

### 什么时候使用？
当你有多个表单字段需要管理验证和提交时。

### 核心API

```typescript
import { useForm } from '@/hooks/useForm';

interface FormValues {
  email: string;
  password: string;
}

const { values, errors, handleChange, handleSubmit, isSubmitting } = useForm<FormValues>({
  initialValues: {
    email: '',
    password: '',
  },
  validate: (values) => {
    const errors: Partial<Record<keyof FormValues, string>> = {};
    if (!values.email) errors.email = '邮箱不能为空';
    if (!values.password) errors.password = '密码不能为空';
    return errors;
  },
  onSubmit: async (values) => {
    // 处理表单提交
    await api.login(values.email, values.password);
  },
  onSuccess: () => {
    console.log('提交成功');
  },
  onError: (error) => {
    console.error('提交失败:', error.message);
  },
});
```

### 完整示例

```typescript
export function LoginForm() {
  const { values, handleChange, handleSubmit, isSubmitting } = useForm({
    initialValues: { email: '', password: '' },
    validate: (v) => ({
      email: !v.email ? '邮箱必填' : undefined,
      password: !v.password ? '密码必填' : undefined,
    }),
    onSubmit: async (values) => {
      await api.login(values.email, values.password);
    },
  });

  return (
    <form onSubmit={handleSubmit}>
      <input
        name="email"
        value={values.email}
        onChange={handleChange}
      />
      <input
        name="password"
        type="password"
        value={values.password}
        onChange={handleChange}
      />
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? '登录中...' : '登录'}
      </button>
    </form>
  );
}
```

---

## 4️⃣ 后端验证工具 - `backend/app/core/validators_util.py`

### 什么时候使用？
在任何需要验证用户输入的场景中。

### 核心验证函数

#### `validate_email(email: str)`
验证邮箱格式和长度。

```python
from app.core.validators_util import validate_email, ValidationError

try:
    validate_email(user_input_email)
except ValidationError as e:
    return {"error": e.detail}
```

#### `validate_password(password: str, min_length=8)`
验证密码强度（长度、大小写、数字）。

```python
from app.core.validators_util import validate_password

try:
    validate_password(user_input_password)  # 默认至少8个字符
    validate_password(pin, min_length=4)    # 自定义长度
except ValidationError as e:
    return {"error": e.detail}
```

#### `validate_name(name: str, min_length=2, max_length=100)`
验证名字（长度和字符）。

```python
from app.core.validators_util import validate_name

try:
    validate_name(user_input_name)
except ValidationError as e:
    return {"error": e.detail}
```

#### `validate_title(title: str, min_length=1, max_length=200)`
验证标题（用于聊天、文章等）。

```python
from app.core.validators_util import validate_title

try:
    validate_title(chat_title)
except ValidationError as e:
    return {"error": e.detail}
```

### 完整后端示例

```python
from app.core.validators_util import (
    validate_email, 
    validate_password, 
    validate_name,
    ValidationError
)

@router.post("/register")
def register(user_data: UserRegister, db: Session = Depends(get_db)):
    # 验证所有输入
    try:
        validate_email(user_data.email)
        validate_password(user_data.password)
        validate_name(user_data.name)
    except ValidationError as e:
        raise e  # ValidationError 继承自 HTTPException
    
    # 创建用户...
    return {"message": "注册成功"}
```

### ValidationError 使用

```python
from app.core.validators_util import ValidationError

# ValidationError 继承自 HTTPException，可以直接抛出
raise ValidationError("邮箱格式不正确")

# 自定义状态码
raise ValidationError(
    "该邮箱已被注册",
    status_code=status.HTTP_409_CONFLICT
)
```

---

## 📚 使用建议

### 什么时候用什么？

| 场景 | 使用的工具/Hook |
|------|-----------------|
| API错误处理 | `validateResponse()` |
| 编辑/删除功能 | `useEditState` |
| 多字段表单 | `useForm` |
| 输入验证 (后端) | `validators_util` |
| 加载状态 | `useState` (简单) 或 自定义Hook |

### 最佳实践

1. **优先使用现有工具**
   - 在创建新的状态管理代码前，先检查是否有现成的Hook
   - 验证逻辑必须使用集中的验证函数

2. **类型安全**
   ```typescript
   // ✅ 好
   const response = validateResponse<UserProfile>(resp, '加载失败');
   
   // ❌ 不好
   const response = validateResponse(resp, '加载失败');
   ```

3. **错误处理**
   ```typescript
   // ✅ 好 - 统一使用 validateResponse
   return validateResponse<T>(response, '操作失败');
   
   // ❌ 不好 - 手动处理错误
   if (!response.ok) { /* ... */ }
   ```

4. **组件状态管理**
   ```typescript
   // ✅ 好
   const { isEditing, editValue, ... } = useEditState({...});
   
   // ❌ 不好
   const [isEditing, setEditing] = useState(false);
   const [editValue, setEditValue] = useState(value);
   // ... 更多 useState
   ```

---

## 🐛 常见问题

### Q: 如何在其他组件中使用 `useEditState`?
**A:** 导入Hook并传入配置对象：
```typescript
import { useEditState } from '@/hooks';
// 在组件中使用
```

### Q: `validateResponse` 如何处理Pydantic错误？
**A:** 自动处理。如果服务器返回Pydantic验证错误（嵌套数组），会提取第一个错误。

### Q: 后端验证失败时如何返回错误？
**A:** 所有`validator_util`中的验证函数在失败时都会抛出`ValidationError`，它继承自`HTTPException`，可直接返回给客户端。

### Q: 能在其他Hook中使用这些工具吗？
**A:** 可以。这些都是通用工具，但注意遵循React Hook规则（不能条件调用）。

### Q: 如何扩展验证器？
**A:** 编辑`backend/app/core/validators_util.py`增加新的验证函数。

---

## 📖 更多资源

- 详细优化报告: [OPTIMIZATION_REPORT.md](./OPTIMIZATION_REPORT.md)
- 优化总结: [OPTIMIZATION_SUMMARY.md](./OPTIMIZATION_SUMMARY.md)  
- 优化检查清单: [OPTIMIZATION_CHECKLIST.md](./OPTIMIZATION_CHECKLIST.md)

---

**最后更新**: 2024年  
**维护者**: AI Assistant  

有问题？查看代码注释或参考上述文档！ 🚀

