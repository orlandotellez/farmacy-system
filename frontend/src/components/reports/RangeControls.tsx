/* Range control for the report header: the Cajora preset pill track above the
   desde/hasta date inputs the period is read from. */

import { Input } from "@/components/ui";
import { cx } from "@/lib/utils/cx";
import { RANGE_PRESETS } from "./dateRange";
import type { RangePresetId } from "./dateRange";
import styles from "./RangeControls.module.css";

export interface RangeControlsProps {
  from: string;
  to: string;
  activePreset: RangePresetId | null;
  onFromChange(value: string): void;
  onToChange(value: string): void;
  onPresetChange(preset: RangePresetId): void;
}

export function RangeControls({
  from,
  to,
  activePreset,
  onFromChange,
  onToChange,
  onPresetChange,
}: RangeControlsProps) {
  return (
    <div className={styles.controls}>
      <div className={styles.presets} role="group" aria-label="Períodos rápidos">
        {RANGE_PRESETS.map((preset) => {
          const active = preset.id === activePreset;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              className={cx(styles.preset, active && styles.presetActive)}
              onClick={() => onPresetChange(preset.id)}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
      <div className={styles.dates}>
        <div className={styles.dateField}>
          <Input
            label="Desde"
            type="date"
            value={from}
            max={to.length > 0 ? to : undefined}
            onChange={(event) => onFromChange(event.target.value)}
          />
        </div>
        <div className={styles.dateField}>
          <Input
            label="Hasta"
            type="date"
            value={to}
            min={from.length > 0 ? from : undefined}
            onChange={(event) => onToChange(event.target.value)}
          />
        </div>
      </div>
    </div>
  );
}
