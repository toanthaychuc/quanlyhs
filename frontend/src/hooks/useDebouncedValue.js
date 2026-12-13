import { useState, useEffect, startTransition } from 'react';

/**
 * Trì hoãn cập nhật giá trị nặng (biên dịch/xem trước LaTeX) sau khi người dùng ngừng gõ,
 * kết hợp startTransition để các thao tác gõ phím không bao giờ bị khựng.
 */
export function useDebouncedValue(value, delay = 260) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      startTransition(() => {
        setDebounced(value);
      });
    }, delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
