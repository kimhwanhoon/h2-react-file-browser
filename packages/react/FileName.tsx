// Keep a Latin extension together when the base name contains RTL text.
export function FileName({ name }: { name: string }) {
  const dot = name.lastIndexOf(".");
  if (
    dot <= 0 ||
    !/[\u0590-\u08ff]/.test(name) ||
    !/^[a-z0-9]+$/i.test(name.slice(dot + 1))
  )
    return <bdi>{name}</bdi>;
  return (
    <span dir="ltr" className="bidi-name">
      <bdi>{name.slice(0, dot)}</bdi>
      <span dir="ltr">{name.slice(dot)}</span>
    </span>
  );
}
