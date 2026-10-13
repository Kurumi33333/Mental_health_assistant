/**
 * 前端通用工具函数库
 * 补充项目缺失的helper函数
 *
 * 时间格式化约定（重要）：
 *   全项目**只保留这一套**时间格式化实现。
 *   历史上还存在一套基于 dayjs 的 `utils/formatTime.ts`，它把裸时间串按
 *   **本地时间**解析，而本文件按 **UTC** 解析——同一个字符串两者相差一个时区
 *   （国内 8 小时）。两套并存会在不同页面显示出不同的时间，已于 2026-10-09 合并到本文件。
 */

// ============ 日期格式化 ============

/**
 * 时区后缀判定：必须同时覆盖 `Z`、`+HH:MM` 与 `-HH:MM`。
 * 早期实现只判断 `+`，漏掉负偏移（`...-05:00` 会被误补 `Z` 而变成非法时间）。
 */
const TIMEZONE_SUFFIX_RE = /(?:[Zz]|[+-]\d{2}:?\d{2})$/;

/**
 * 把后端时间字符串 / Date 统一解析为 Date，解析失败返回 null。
 *
 * 关键点：后端（SQLite + `DateTime(timezone=True)`）实际存的是 **naive UTC**，
 * 序列化后可能不带时区标记。这类字符串若直接 `new Date(...)`，浏览器会按
 * **本地时区** 解析，导致整体偏差一个时区。因此这里对「有时间、无时区」的
 * 字符串补 `Z`，明确声明其为 UTC。
 */
function toDate(date: string | Date | null | undefined): Date | null {
  if (!date) return null;

  if (date instanceof Date) {
    return isNaN(date.getTime()) ? null : date;
  }

  const trimmed = date.trim();
  const hasTime = trimmed.includes('T') || trimmed.includes(' ');
  const hasZone = TIMEZONE_SUFFIX_RE.test(trimmed);
  const normalized = hasTime && !hasZone ? `${trimmed.replace(' ', 'T')}Z` : trimmed;

  const parsed = new Date(normalized);
  return isNaN(parsed.getTime()) ? null : parsed;
}

const pad2 = (value: number) => String(value).padStart(2, '0');

/**
 * 格式化日期
 * @param date - 日期字符串或Date对象
 * @param format - 格式 ('date' | 'datetime' | 'time' | 'relative')
 */
export function formatDate(
  date: string | Date | null | undefined,
  format: 'date' | 'datetime' | 'time' | 'relative' = 'datetime'
): string {
  const d = toDate(date);
  if (!d) return '-';

  switch (format) {
    case 'date':
      return `${d.getFullYear()}年${pad2(d.getMonth() + 1)}月${pad2(d.getDate())}日`;

    case 'time':
      return d.toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
      });

    case 'datetime':
      return `${d.getFullYear()}年${pad2(d.getMonth() + 1)}月${pad2(d.getDate())}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

    case 'relative':
      return formatRelativeTime(d);

    default:
      return d.toISOString();
  }
}

/**
 * 完整日期时间（含秒），用于 tooltip 等需要精确时间的场景。
 * 例如 "2026-10-09 14:25:38"。
 */
export function formatFullDateTime(date: string | Date | null | undefined): string {
  const d = toDate(date);
  if (!d) return '-';
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

/**
 * 相对时间格式化（"刚刚"、"3分钟前"）
 */
export function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;

  return formatDate(date, 'date');
}

/**
 * 格式化短日期（图表用，如 "1/15"）
 */
export function formatShortDate(date: string | Date): string {
  const d = toDate(date);
  if (!d) return '-';
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

/**
 * 格式化完整日期（ISO格式，如 "2024-01-15"）
 */
export function formatFullDate(date: string | Date): string {
  const d = toDate(date);
  if (!d) return '-';
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
