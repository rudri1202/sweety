export function Stats({ report }) {
  const items = [
    ['Average', report.average?.toFixed(1), 'mg/dl'],
    ['Highest', report.highest, 'mg/dl'],
    ['Lowest', report.lowest, 'mg/dl'],
    ['Readings', report.count],
  ];

  return (
    <dl className="stats">
      {items.map(([label, value, unit]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {value ?? '–'} {unit && value != null && <small>{unit}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
