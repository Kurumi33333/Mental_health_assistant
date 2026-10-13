import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

/**
 * tailwind-merge 的默认配置不认识本项目自定义的排版工具类（styles/utilities-typography.css
 * 里定义在 @layer utilities 的 text-token-* 系列），会把它们按 text-* 的兜底规则归成
 * 「文字颜色」。结果是同一个 cn() 里只要还有 text-foreground / text-muted-foreground
 * 之类的颜色类，字号类就会被当作冲突项丢掉 —— 时间戳、tooltip、输入框、对话框等
 * 11 处的字号 token 全部静默失效。
 *
 * 这类失效在源码、类型检查、构建产物里都看不出来（类名是被 cn() 在运行时丢掉的），
 * 所以显式把 token-* 注册进 font-size 分组修正它。
 *
 * 用「谓词」而不是硬编码名单：将来在 utilities-typography.css 里新增 text-token-xxx
 * 会自动被识别为字号，不会漏注册。scripts/check-token-drift.mjs 里有一条门禁守着
 * 这个不变量（直接加载本模块做行为验证）。
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: [(value: string) => value.startsWith('token-')] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
