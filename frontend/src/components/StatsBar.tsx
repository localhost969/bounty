'use client';

import React from 'react';

interface StatsBarProps {
  total: number;
  highPriority: number;
  selectedCount: number;
  uniqueDomains: number;
}

export const StatsBar: React.FC<StatsBarProps> = ({
  total,
  highPriority,
  selectedCount,
  uniqueDomains,
}) => {
  return (
    <div className="h-9 bg-background border-b border-border px-4 flex items-center gap-6 text-xs text-textMuted font-mono">
      <div>
        Total Captured: <span className="text-textPrimary font-semibold">{total}</span>
      </div>
      <div>
        High Priority: <span className="text-accentRed font-semibold">{highPriority}</span>
      </div>
      <div>
        In Context: <span className="text-accentBlue font-semibold">{selectedCount}</span>
      </div>
      <div>
        Domains: <span className="text-textPrimary font-semibold">{uniqueDomains}</span>
      </div>
    </div>
  );
};
