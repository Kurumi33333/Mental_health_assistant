import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';

dayjs.locale('zh-cn');

function parseTime(iso: string) {
  return dayjs(iso);
}

export function formatRelative(iso: string): string {
  const time = parseTime(iso);
  if (!time.isValid()) return '--';

  const now = dayjs();
  const seconds = now.diff(time, 'second');
  if (seconds < 60) return '刚刚';

  const minutes = now.diff(time, 'minute');
  if (minutes < 60) return `${minutes}分钟前`;

  if (now.isSame(time, 'day')) {
    const hours = now.diff(time, 'hour');
    return `${hours}小时前`;
  }

  if (now.subtract(1, 'day').isSame(time, 'day')) {
    return `昨天 ${time.format('HH:mm')}`;
  }

  if (now.isSame(time, 'year')) {
    return time.format('MM-DD HH:mm');
  }

  return time.format('YYYY-MM-DD HH:mm');
}

export function formatFull(iso: string): string {
  const time = parseTime(iso);
  if (!time.isValid()) return '--';
  return time.format('YYYY-MM-DD HH:mm:ss');
}
