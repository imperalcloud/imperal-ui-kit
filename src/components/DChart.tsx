'use client';

import React, { Suspense, useEffect, useId, useState } from 'react';
import type { ChartDataPoint, UIComponent } from '../types';
import { useImperalUI } from '../ImperalUIProvider';
import { CHART_SERIES } from './chartTokens';
import type { DChartType } from './DChartView';
import { ViewSkeleton } from './ViewSkeleton';

const LazyDChartView = React.lazy(() => import('./DChartView'));

export const DChart: UIComponent = ({ node }) => {
  const ui = useImperalUI();
  const {
    chart_type = 'line',
    data = [],
    series = [],
    height = 200,
    x_key = 'name',
    show_legend = false,
    y2_keys = [],
    title = 'Chart',
    description = '',
    show_data_table = false,
  } = node.props as {
    chart_type?: DChartType;
    data?: ChartDataPoint[];
    series?: { key: string; label?: string; color?: string }[];
    height?: number | string;
    x_key?: string;
    show_legend?: boolean;
    y2_keys?: string[];
    title?: string;
    description?: string;
    show_data_table?: boolean;
  };

  const titleId = useId();
  const descriptionId = useId();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const resolvedSeries = series.length
    ? series
    : data.length
      ? Object.keys(data[0])
          .filter((key) => key !== x_key)
          .map((key, index) => ({ key, label: key, color: CHART_SERIES[index % CHART_SERIES.length] }))
      : [];

  const safeHeight =
    typeof height === 'number'
      ? `clamp(12rem, ${Math.max(20, Math.min(70, height / 5))}vw, ${Math.max(12, height / 16)}rem)`
      : height;

  if (!data.length) {
    return (
      <div role="status" className="surface imp-d-panel flex min-h-48 items-center justify-center text-sm imp-d-tx-m">
        {ui.messages.noData}
      </div>
    );
  }

  const fallback = (
    <ViewSkeleton
      variant="card"
      rows={3}
      label={`Loading ${title}`}
      className="h-full"
    />
  );

  const dataTable = (
    <div className={show_data_table ? 'mt-3 overflow-x-auto' : 'sr-only'}>
      <table>
        <caption>{title} data</caption>
        <thead>
          <tr>
            <th scope="col">{x_key}</th>
            {resolvedSeries.map((item) => (
              <th scope="col" key={item.key}>
                {item.label ?? item.key}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={`${String(row[x_key])}-${index}`}>
              <th scope="row">{String(row[x_key] ?? '')}</th>
              {resolvedSeries.map((item) => (
                <td key={item.key}>{String(row[item.key] ?? '')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <figure aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} className="min-w-0">
      <figcaption id={titleId} className="sr-only">
        {title}
      </figcaption>
      {description && (
        <p id={descriptionId} className="sr-only">
          {description}
        </p>
      )}
      <div
        role="img"
        aria-label={`${title}. ${data.length} data points.`}
        style={{ height: safeHeight, minHeight: '12rem', maxHeight: '70dvh' }}
      >
        {mounted ? (
          <Suspense fallback={fallback}>
            <LazyDChartView
              chart_type={chart_type}
              data={data}
              x_key={x_key}
              show_legend={show_legend}
              y2_keys={y2_keys}
              resolvedSeries={resolvedSeries}
            />
          </Suspense>
        ) : (
          fallback
        )}
      </div>
      {dataTable}
    </figure>
  );
};
