export type BenchmarkPayload = {
  fd?: string;
  gold?: string;
  festival?: string;
  time?: string;
};

export type BenchmarkDisplayItem = {
  icon: string;
  label: string;
};

export function formatBenchmarks(
  benchmarks: BenchmarkPayload
): BenchmarkDisplayItem[] {
  const items: BenchmarkDisplayItem[] = [];

  if (benchmarks.time) {
    items.push({
      icon: '⏳',
      label: benchmarks.time,
    });
  }

  if (benchmarks.fd) {
    items.push({
      icon: '📈',
      label: benchmarks.fd,
    });
  }

  if (benchmarks.gold) {
    items.push({
      icon: '🪙',
      label: benchmarks.gold,
    });
  }

  if (benchmarks.festival) {
    items.push({
      icon: '🎉',
      label: benchmarks.festival,
    });
  }

  return items;
}
