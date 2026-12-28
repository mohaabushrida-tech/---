/**
 * المنطق المساعد · البوابة العامة والسمة والبحث
 * أبرز الصادرات: MenuNavKey، resolveNextMenuIndex
 */
export type MenuNavKey = 'ArrowDown' | 'ArrowUp' | 'Home' | 'End';

export function resolveNextMenuIndex(
  currentIndex: number,
  key: string,
  itemCount: number
): number | null {
  if (itemCount <= 0) return null;

  switch (key) {
    case 'ArrowDown':
      if (currentIndex < 0 || currentIndex >= itemCount - 1) return 0;
      return currentIndex + 1;
    case 'ArrowUp':
      if (currentIndex <= 0) return itemCount - 1;
      return currentIndex - 1;
    case 'Home':
      return 0;
    case 'End':
      return itemCount - 1;
    default:
      return null;
  }
}
