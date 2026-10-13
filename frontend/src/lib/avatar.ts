const CJK_PATTERN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

/**
 * 从名字推导头像兜底文字。
 * - 中日韩文字：取首个字（"张三" → "张"）
 * - 拉丁文多词：取前两个词的首字母并大写（"Ada Lovelace" → "AL"）
 * - 其余：取前两个字符并大写
 *
 * 单独放在 lib 下（而不是和 Avatar 组件同文件），以满足 react-refresh 的
 * only-export-components 约束。
 */
export function getAvatarInitials(name?: string | null): string {
  const trimmed = (name ?? '').trim();
  if (!trimmed) return '';

  if (CJK_PATTERN.test(trimmed)) {
    return [...trimmed][0] ?? '';
  }

  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${[...words[0]][0]}${[...words[1]][0]}`.toUpperCase();
  }

  return [...trimmed].slice(0, 2).join('').toUpperCase();
}
