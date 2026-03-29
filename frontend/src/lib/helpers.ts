/**
 * 前端通用工具函数库
 * 补充项目缺失的helper函数
 */

// ============ 日期格式化 ============

/**
 * 格式化日期
 * @param date - 日期字符串或Date对象
 * @param format - 格式 ('date' | 'datetime' | 'time' | 'relative')
 */
export function formatDate(
  date: string | Date | null | undefined,
  format: 'date' | 'datetime' | 'time' | 'relative' = 'datetime'
): string {
  if (!date) return '-';

  let d: Date;
  if (typeof date === 'string') {
    // 处理后端可能返回的缺少 'Z' 的 UTC 时间字符串
    // 如果包含 'T' 或空格且不带 'Z' 或时区偏移，则假设它是 UTC
    const hasTime = date.includes('T') || date.includes(' ');
    const hasZone = date.includes('Z') || date.includes('+');
    if (hasTime && !hasZone) {
      // 转换为标准 ISO 并添加 Z
      const isoStr = date.replace(' ', 'T') + 'Z';
      d = new Date(isoStr);
    } else {
      d = new Date(date);
    }
  } else {
    d = date;
  }
  
  if (isNaN(d.getTime())) return '-';

  switch (format) {
    case 'date':
      return `${d.getFullYear()}年${String(d.getMonth() + 1).padStart(2, '0')}月${String(d.getDate()).padStart(2, '0')}日`;
    
    case 'time':
      return d.toLocaleTimeString('zh-CN', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    
    case 'datetime':
      return `${d.getFullYear()}年${String(d.getMonth() + 1).padStart(2, '0')}月${String(d.getDate()).padStart(2, '0')}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    
    case 'relative':
      return formatRelativeTime(d);
    
    default:
      return d.toISOString();
  }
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
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

/**
 * 格式化完整日期（ISO格式，如 "2024-01-15"）
 */
export function formatFullDate(date: string | Date): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
