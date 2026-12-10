'use client';

import { ICON_OPTIONS, COLOR_OPTIONS } from '@/types';
import EventIcon from './EventIcon';

type Props = {
  iconName: string | null;
  iconColor: string | null;
  onChange: (iconName: string | null, iconColor: string | null) => void;
};

export default function IconPicker({ iconName, iconColor, onChange }: Props) {
  const activeColor = iconColor ?? COLOR_OPTIONS[6]; // default blue

  return (
    <div className="space-y-3">
      <div>
        <div className="text-xs text-fg-subtle mb-2">Icon</div>
        <div className="grid grid-cols-8 gap-1.5">
          <button
            type="button"
            onClick={() => onChange(null, null)}
            className={`aspect-square flex items-center justify-center rounded-md border text-xs ${
              !iconName ? 'border-fg bg-bg-subtle' : 'border-border hover:border-fg-subtle'
            }`}
            title="No icon"
          >
            —
          </button>
          {ICON_OPTIONS.map(name => (
            <button
              key={name}
              type="button"
              onClick={() => onChange(name, activeColor)}
              className={`aspect-square flex items-center justify-center rounded-md border transition ${
                iconName === name ? 'border-fg bg-bg-subtle' : 'border-border hover:border-fg-subtle'
              }`}
              title={name}
            >
              <EventIcon name={name} color={iconName === name ? activeColor : undefined} size={18} />
            </button>
          ))}
        </div>
      </div>

      {iconName && (
        <div>
          <div className="text-xs text-fg-subtle mb-2">Color</div>
          <div className="flex gap-1.5">
            {COLOR_OPTIONS.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => onChange(iconName, c)}
                className={`w-7 h-7 rounded-full border-2 transition ${
                  iconColor === c ? 'border-fg scale-110' : 'border-transparent hover:scale-105'
                }`}
                style={{ background: c }}
                title={c}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
