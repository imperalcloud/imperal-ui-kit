'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartDataPoint } from '../types';
import { CHART_AXIS_STYLE, CHART_SERIES, CHART_TOOLTIP_STYLE } from './chartTokens';

export type DChartType = 'line' | 'bar' | 'pie';

export interface DChartViewProps {
  chart_type: DChartType;
  data: ChartDataPoint[];
  x_key: string;
  show_legend: boolean;
  y2_keys: string[];
  resolvedSeries: { key: string; label?: string; color?: string }[];
}

const PALETTE = CHART_SERIES;
const TOOLTIP_STYLE = CHART_TOOLTIP_STYLE;
const AXIS_STYLE = CHART_AXIS_STYLE;

export default function DChartView({
  chart_type,
  data,
  x_key,
  show_legend,
  y2_keys,
  resolvedSeries,
}: DChartViewProps) {
  const y2Set = React.useMemo(() => new Set(y2_keys), [y2_keys]);
  const chartProps = { data, margin: { top: 4, right: 8, left: -16, bottom: 0 } };

  return (
    <ResponsiveContainer width="100%" height="100%">
      {chart_type === 'pie' ? (
        <PieChart>
          <Pie
            data={data}
            dataKey={resolvedSeries[0]?.key ?? 'value'}
            nameKey={x_key}
            cx="50%"
            cy="50%"
            outerRadius="70%"
            label
            labelLine={false}
          >
            {data.map((_, index) => (
              <Cell key={index} fill={PALETTE[index % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          {show_legend && <Legend />}
        </PieChart>
      ) : chart_type === 'bar' ? (
        <BarChart {...chartProps}>
          <XAxis dataKey={x_key} tick={AXIS_STYLE} axisLine={false} tickLine={false} />
          <YAxis yAxisId="left" tick={AXIS_STYLE} axisLine={false} tickLine={false} width={40} />
          {y2Set.size > 0 && (
            <YAxis yAxisId="right" orientation="right" tick={AXIS_STYLE} axisLine={false} tickLine={false} width={40} />
          )}
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={{ fill: 'color-mix(in srgb, var(--imp-color-text) 4%, transparent)' }}
          />
          {show_legend && <Legend />}
          {resolvedSeries.map((item, index) => (
            <Bar
              key={item.key}
              dataKey={item.key}
              name={item.label ?? item.key}
              yAxisId={y2Set.has(item.key) ? 'right' : 'left'}
              fill={item.color ?? PALETTE[index % PALETTE.length]}
              radius={[3, 3, 0, 0]}
            />
          ))}
        </BarChart>
      ) : (
        <LineChart {...chartProps}>
          <XAxis dataKey={x_key} tick={AXIS_STYLE} axisLine={false} tickLine={false} />
          <YAxis yAxisId="left" tick={AXIS_STYLE} axisLine={false} tickLine={false} width={40} />
          {y2Set.size > 0 && (
            <YAxis yAxisId="right" orientation="right" tick={AXIS_STYLE} axisLine={false} tickLine={false} width={40} />
          )}
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          {show_legend && <Legend />}
          {resolvedSeries.map((item, index) => (
            <Line
              key={item.key}
              type="monotone"
              dataKey={item.key}
              name={item.label ?? item.key}
              yAxisId={y2Set.has(item.key) ? 'right' : 'left'}
              stroke={item.color ?? PALETTE[index % PALETTE.length]}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      )}
    </ResponsiveContainer>
  );
}
