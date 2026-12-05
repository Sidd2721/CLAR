type BenchmarkItem = {
  icon: string;
  label: string;
};

type Props = {
  title?: string;
  items: BenchmarkItem[];
};

export function BenchmarkPanel({ title, items }: Props) {
  if (items.length === 0) return null;

  return (
    <div
      style={{
        marginTop: 20,
        padding: 16,
        borderRadius: 8,
        background: '#f8fafc',
      }}
    >
      <p style={{ fontSize: 14, marginBottom: 8 }}>
        {title ?? 'If redirected, this could become:'}
      </p>

      <ul style={{ paddingLeft: 16 }}>
        {items.map((item, idx) => (
          <li key={idx} style={{ marginBottom: 6 }}>
            {item.icon} {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
