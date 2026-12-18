export function fileWindow(
  count: number,
  columns: number,
  stride: number,
  offset: number,
  height: number,
) {
  const rows = Math.ceil(count / columns);
  const first = Math.max(
    0,
    Math.min(rows - 1, Math.floor(offset / stride)) - 5,
  );
  const end = Math.min(
    rows,
    Math.max(first + 1, Math.ceil((offset + height) / stride) + 5),
  );
  return {
    start: first * columns,
    end: Math.min(count, end * columns),
    top: first * stride,
    bottom: (rows - end) * stride,
  };
}
export function keyboardIndex(
  key: string,
  current: number,
  count: number,
  columns: number,
) {
  const next: Record<string, number> = {
    ArrowDown: current + columns,
    ArrowUp: current - columns,
    Home: 0,
    End: count - 1,
  };
  if (columns > 1) {
    next.ArrowLeft = current - 1;
    next.ArrowRight = current + 1;
  }
  if (!Object.hasOwn(next, key)) return;
  return Math.min(count - 1, Math.max(0, next[key]));
}
