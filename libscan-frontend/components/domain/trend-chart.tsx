type Point = { date: string; borrowed: number; returned: number };

function shortDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

export function TrendChart({ data }: { data: Point[] }) {
  const width = 720;
  const height = 220;
  const padding = { top: 16, right: 16, bottom: 28, left: 32 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  const max = Math.max(
    1,
    ...data.map((point) => Math.max(point.borrowed, point.returned)),
  );

  const x = (index: number) =>
    padding.left + (data.length <= 1 ? 0 : (index / (data.length - 1)) * innerWidth);
  const y = (value: number) => padding.top + innerHeight - (value / max) * innerHeight;

  const line = (key: "borrowed" | "returned") =>
    data
      .map((point, index) => `${index === 0 ? "M" : "L"}${x(index)},${y(point[key])}`)
      .join(" ");

  const ticks = Array.from(
    new Set([0, 0.5, 1].map((ratio) => Math.round(max * ratio))),
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4 text-xs text-ink-soft">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-5 rounded-full bg-brand-700" />
          dipinjam
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-5 rounded-full bg-info" />
          dikembalikan
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Grafik tren peminjaman dan pengembalian"
        className="mt-2 h-auto w-full"
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={y(tick)}
              y2={y(tick)}
              stroke="var(--color-line)"
              strokeWidth="1"
            />
            <text
              x={padding.left - 6}
              y={y(tick) + 3}
              textAnchor="end"
              className="fill-muted text-xs"
            >
              {tick}
            </text>
          </g>
        ))}

        <path d={line("borrowed")} fill="none" stroke="var(--color-brand-700)" strokeWidth="2" />
        <path d={line("returned")} fill="none" stroke="var(--color-info)" strokeWidth="2" />

        {data.map((point, index) => (
          <g key={point.date}>
            <circle cx={x(index)} cy={y(point.borrowed)} r="2.5" fill="var(--color-brand-700)" />
            <circle cx={x(index)} cy={y(point.returned)} r="2.5" fill="var(--color-info)" />
          </g>
        ))}

        {[0, Math.floor((data.length - 1) / 2), data.length - 1]
          .filter((index, position, list) => list.indexOf(index) === position)
          .map((index) => (
            <text
              key={index}
              x={x(index)}
              y={height - 8}
              textAnchor="middle"
              className="fill-muted text-xs"
            >
              {shortDate(data[index].date)}
            </text>
          ))}
      </svg>

      <div className="sr-only">
      <table>
        <caption>Tren peminjaman dan pengembalian per hari</caption>
        <thead>
          <tr>
            <th scope="col">Tanggal</th>
            <th scope="col">Dipinjam</th>
            <th scope="col">Dikembalikan</th>
          </tr>
        </thead>
        <tbody>
          {data.map((point) => (
            <tr key={point.date}>
              <th scope="row">{point.date}</th>
              <td>{point.borrowed}</td>
              <td>{point.returned}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
