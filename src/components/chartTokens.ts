/**
 * The kit's chart colours and tooltip look, shared by the declarative chart (DChart) and the light charts of the work
 * pieces (the home's spend bars), so every chart reads the same tokens. No chart library here: a light chart imports
 * only this.
 */
// The categorical series of @imperal/design-tokens (>= 3:1 to the page, series 1..6 pairwise
// distinct, per theme). The semantic fallback keeps a chart coloured on a token snapshot that
// predates the dark-theme series.
export const CHART_SERIES = [
  'var(--imp-chart-series-1, var(--imp-color-primary))',
  'var(--imp-chart-series-2, var(--imp-color-success))',
  'var(--imp-chart-series-3, var(--imp-color-danger))',
  'var(--imp-chart-series-4, var(--imp-color-warning))',
  'var(--imp-chart-series-5, var(--imp-color-info))',
  'var(--imp-chart-series-6, var(--imp-color-accent))',
  'var(--imp-chart-series-7, var(--imp-color-danger))',
  'var(--imp-chart-series-8, var(--imp-color-warning))',
];
export const CHART_TOOLTIP_STYLE = { backgroundColor: 'var(--imp-color-surface-2)', border: '0', borderRadius: 'var(--imp-radius-md)', boxShadow: 'var(--imp-elevation-overlay)', color: 'var(--imp-color-text)', fontSize: '.75rem' };
export const CHART_AXIS_STYLE = { fill: 'var(--imp-color-text-subtle)', fontSize: '.6875rem' };
