import { describe, it, expect } from 'vitest';
import { sectionLabel, citationHref } from './citation-link';
import { buildPeriodChartPath } from '@/utils/period-chart-path';

describe('sectionLabel', () => {
  it('returns human label for visits', () => {
    expect(sectionLabel('visits')).toBe('Visit Notes');
  });

  it('returns human label for plan-of-care', () => {
    expect(sectionLabel('plan-of-care')).toBe('Plan of Care');
  });

  it('returns section id as-is for unknown sections', () => {
    expect(sectionLabel('unknown-xyz')).toBe('unknown-xyz');
  });
});

describe('citationHref', () => {
  it('returns period chart URL when episodeId is provided', () => {
    expect(citationHref('visits', 'ep-1', 'ref-1')).toBe(
      buildPeriodChartPath('ep-1', { section: 'visits' }),
    );
  });

  it('returns referral fallback URL when episodeId is null', () => {
    expect(citationHref('visits', null, 'ref-1')).toBe('/app/clinical/ref-1');
  });
});
