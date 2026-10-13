# Common Mistakes

## ActionBar 淡入无效
- 症状：hover 后 `ActionBar` 瞬间出现，没有渐入
- 原因：把动画绑定在第三方 `autohide` / `autohideFloat` / `[data-floating]` 状态上，显隐被第三方内部逻辑接管
- 正确做法：保留原生 action 能力，显隐与 `opacity` 过渡由本地 CSS 控制；基础态直接写 `opacity: 0`，hover/focus 时切到 `opacity: 1`

## ActionBar 挤压正文
- 症状：hover 前后消息文字上下偏移，布局抖动
- 原因：`ActionBar` 虽然透明，但仍在文档流里占位；`opacity: 0` 不等于不占位
- 正确做法：`ActionBar` 必须用 `absolute` / overlay 脱离文档流，不要放进正常 `flex` / `mt-*` / `w-full` 占位容器

## ActionBar 看得见但点不到
- 症状：hover 后按钮出现，但鼠标一移过去就消失，无法点击
- 原因：消息与浮层之间有 hover 断链缝隙，常见于 `top-full` 后再加 `mt-*`
- 正确做法：浮层紧贴触发区放置；同时保证 `ActionBar` 自身 hover 时继续可见

## ActionBar 隐形但可点击
- 症状：按钮不可见，但鼠标能点中隐藏区域
- 原因：只改了 `opacity`，没控制指针事件
- 正确做法：隐藏态 `pointer-events: none`，显示态 `pointer-events: auto`

## 别用兄弟节点的 `group` 做 ActionBar hover 控制
- 原因：`group-hover` 只对真实祖先 `.group` 生效，`ActionBar` 收不到 hover 状态
- 改用：让 `.group` 包住消息内容和 `ActionBar`

## 别用 `autohide="not-last"` 做统一 hover 淡入
- 原因：最后一条消息会默认常显，看不到 hover 渐入效果
- 改用：需要统一 hover 淡入时，关闭第三方自动隐藏，显隐完全交给本地 CSS
