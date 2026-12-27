import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDate, listDays } from '../lib/dates.js';
import { getSlot, getTarget, SLOTS } from '../lib/readings.js';

const COLORS = { line: '#b5174f', surface: '#fbfdf8', grid: '#dde7d6', text: '#4a6258', target: '#cfe5c9' };
const AXIS_TEXT = { fill: COLORS.text, fontSize: 13 };

/** One point per day: the reading of the chosen slot, or the day's average. */
function toPoints({ from, to, readings }, slotId) {
  const byDay = Map.groupBy(readings, (reading) => reading.date);
  return listDays(from, to).map((date) => {
    const all = byDay.get(date) ?? [];
    const shown = slotId ? all.filter((reading) => reading.slot === slotId) : all;
    const sum = shown.reduce((total, reading) => total + reading.value, 0);
    const value = shown.length ? Math.round((sum * 10) / shown.length) / 10 : null;
    return { date, value, readings: shown };
  });
}

function getScale(points) {
  const values = points.map((point) => point.value).filter((value) => value !== null);
  const bottom = Math.min(50, Math.floor(Math.min(...values) / 50) * 50);
  const top = Math.max(200, Math.ceil(Math.max(...values) / 50) * 50);
  const step = top - bottom > 300 ? 100 : 50;
  const ticks = [];
  for (let tick = bottom; tick < top + step; tick += step) ticks.push(tick);
  return ticks;
}

function ChartTooltip({ active, payload, isAverage }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="chart-tooltip">
      <strong>
        {point.value} mg/dl{isAverage && ' average'}
      </strong>
      <span>{formatDate(point.date)}</span>
      {isAverage &&
        point.readings.map((reading) => (
          <span key={reading.slot}>
            {getSlot(reading.slot).label}: {reading.value}
          </span>
        ))}
    </div>
  );
}

export function MonthChart({ report }) {
  const [slotId, setSlotId] = useState('');
  const points = useMemo(() => toPoints(report, slotId), [report, slotId]);
  const hasPoints = points.some((point) => point.value !== null);
  const target = getTarget(slotId);
  const title = slotId ? getSlot(slotId).label : 'Daily average';

  return (
    <section className="panel" aria-labelledby="chart-title">
      <div className="panel-head">
        <div>
          <h2 id="chart-title">{title}</h2>
          <p className="chart-key">
            <span className="chart-key-target" /> Target range {target.low}–{target.high} mg/dl
          </p>
        </div>
        <label className="inline-select">
          Show
          <select value={slotId} onChange={(event) => setSlotId(event.target.value)}>
            <option value="">Daily average</option>
            {SLOTS.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {slot.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {hasPoints ? (
        <Plot points={points} target={target} isAverage={!slotId} />
      ) : (
        <p className="chart-empty">No {title} readings in this period.</p>
      )}
    </section>
  );
}

function Plot({ points, target, isAverage }) {
  const ticks = getScale(points);

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
        <ReferenceArea y1={target.low} y2={target.high} fill={COLORS.target} fillOpacity={0.6} />
        <CartesianGrid vertical={false} stroke={COLORS.grid} />
        <XAxis
          dataKey="date"
          tickFormatter={(date) => Number(date.slice(8))}
          tick={AXIS_TEXT}
          tickLine={false}
          axisLine={{ stroke: COLORS.grid }}
          minTickGap={16}
        />
        <YAxis
          domain={[ticks[0], ticks.at(-1)]}
          ticks={ticks}
          tick={AXIS_TEXT}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          content={<ChartTooltip isAverage={isAverage} />}
          cursor={{ stroke: COLORS.text, strokeWidth: 1 }}
        />
        <Line
          dataKey="value"
          stroke={COLORS.line}
          strokeWidth={2}
          dot={{ r: 4, fill: COLORS.line, stroke: COLORS.surface, strokeWidth: 2 }}
          activeDot={{ r: 6, fill: COLORS.line, stroke: COLORS.surface, strokeWidth: 2 }}
          connectNulls
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
