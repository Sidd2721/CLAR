interface Props {
  data: Record<string, number>;
}

export default function SimpleBarGraph({ data }: Props) {
  const max = Math.max(...Object.values(data));

  return (
    <div className="space-y-3">
      {Object.entries(data).map(([key, value]) => (
        <div key={key}>
          <div className="flex justify-between text-sm mb-1">
            <span className="capitalize">{key}</span>
            <span>{value}</span>
          </div>
          <div className="w-full bg-gray-200 rounded h-2">
            <div
              className="bg-black h-2 rounded"
              style={{ width: `${(value / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
