import { useState } from 'react';
import { Upload, X } from 'lucide-react';

interface PrintPosition {
  id: string;
  name: string;
  selected: boolean;
  color: string;
  artwork?: File;
}

interface PrintAreaSelectorProps {
  onChange: (positions: PrintPosition[]) => void;
}

export default function PrintAreaSelector({ onChange }: PrintAreaSelectorProps) {
  const [positions, setPositions] = useState<PrintPosition[]>([
    { id: 'center-front', name: 'Center Front', selected: false, color: '' },
    { id: 'center-back', name: 'Center Back', selected: false, color: '' },
    { id: 'left-chest', name: 'Left Chest', selected: false, color: '' },
    { id: 'right-chest', name: 'Right Chest', selected: false, color: '' },
    { id: 'left-sleeve', name: 'Left Sleeve', selected: false, color: '' },
    { id: 'right-sleeve', name: 'Right Sleeve', selected: false, color: '' },
  ]);

  const colors = [
    { value: 'black', label: 'Black', hex: '#000000' },
    { value: 'white', label: 'White', hex: '#FFFFFF' },
    { value: 'red', label: 'Red', hex: '#EF4444' },
    { value: 'blue', label: 'Blue', hex: '#3B82F6' },
    { value: 'green', label: 'Green', hex: '#10B981' },
    { value: 'yellow', label: 'Yellow', hex: '#F59E0B' },
    { value: 'navy', label: 'Navy', hex: '#1E3A8A' },
    { value: 'grey', label: 'Grey', hex: '#6B7280' },
  ];

  function togglePosition(id: string) {
    const updated = positions.map(pos =>
      pos.id === id ? { ...pos, selected: !pos.selected } : pos
    );
    setPositions(updated);
    onChange(updated);
  }

  function updateColor(id: string, color: string) {
    const updated = positions.map(pos =>
      pos.id === id ? { ...pos, color } : pos
    );
    setPositions(updated);
    onChange(updated);
  }

  function handleFileUpload(id: string, file: File | null) {
    const updated = positions.map(pos =>
      pos.id === id ? { ...pos, artwork: file || undefined } : pos
    );
    setPositions(updated);
    onChange(updated);
  }

  function renderGarmentPosition(position: PrintPosition, imagePosition: string) {
    const isSelected = position.selected;
    const colorHex = colors.find(c => c.value === position.color)?.hex || '#3B82F6';

    return (
      <div key={position.id} className="flex flex-col items-center">
        <button
          type="button"
          onClick={() => togglePosition(position.id)}
          className={`relative w-24 h-24 rounded-lg border-2 transition-all ${
            isSelected
              ? 'border-teal-500 bg-teal-50'
              : 'border-slate-300 bg-white hover:border-slate-400'
          }`}
        >
          <div className="absolute inset-0 flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="w-full h-full p-2">
              {imagePosition === 'front' && (
                <>
                  <path d="M30,20 Q50,15 70,20 L70,80 L30,80 Z" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="1"/>
                  <rect x="35" y="30" width="30" height="35" fill={isSelected ? colorHex : '#D1D5DB'} opacity="0.7" rx="2"/>
                </>
              )}
              {imagePosition === 'back' && (
                <>
                  <path d="M30,20 Q50,15 70,20 L70,80 L30,80 Z" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="1"/>
                  <rect x="35" y="25" width="30" height="40" fill={isSelected ? colorHex : '#D1D5DB'} opacity="0.7" rx="2"/>
                </>
              )}
              {imagePosition === 'left-chest' && (
                <>
                  <path d="M30,20 Q50,15 70,20 L70,80 L30,80 Z" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="1"/>
                  <rect x="50" y="30" width="15" height="15" fill={isSelected ? colorHex : '#D1D5DB'} opacity="0.7" rx="1"/>
                </>
              )}
              {imagePosition === 'right-chest' && (
                <>
                  <path d="M30,20 Q50,15 70,20 L70,80 L30,80 Z" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="1"/>
                  <rect x="35" y="30" width="15" height="15" fill={isSelected ? colorHex : '#D1D5DB'} opacity="0.7" rx="1"/>
                </>
              )}
              {imagePosition === 'sleeve' && (
                <>
                  <rect x="30" y="30" width="12" height="50" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="1" rx="6"/>
                  <circle cx="36" cy="45" r="6" fill={isSelected ? colorHex : '#D1D5DB'} opacity="0.7"/>
                </>
              )}
            </svg>
          </div>
        </button>
        <p className="text-xs font-medium text-slate-700 mt-2 text-center">{position.name}</p>

        {isSelected && (
          <div className="mt-2 w-full">
            <select
              value={position.color}
              onChange={(e) => updateColor(position.id, e.target.value)}
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
            >
              <option value="">Select Color</option>
              {colors.map(c => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
        )}
      </div>
    );
  }

  const frontPositions = positions.filter(p => p.id === 'center-front' || p.id === 'left-chest' || p.id === 'right-chest');
  const backPosition = positions.find(p => p.id === 'center-back');
  const sleevePositions = positions.filter(p => p.id.includes('sleeve'));

  return (
    <div className="space-y-6">
      <div>
        <h4 className="text-sm font-semibold text-slate-800 mb-4">Select Print Positions & Colors</h4>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
          {frontPositions.map(pos => {
            let imgPos = 'front';
            if (pos.id === 'left-chest') imgPos = 'left-chest';
            if (pos.id === 'right-chest') imgPos = 'right-chest';
            return renderGarmentPosition(pos, imgPos);
          })}
          {backPosition && renderGarmentPosition(backPosition, 'back')}
          {sleevePositions.map(pos => renderGarmentPosition(pos, 'sleeve'))}
        </div>
      </div>

      {positions.some(p => p.selected) && (
        <div className="border-t border-slate-200 pt-6">
          <h4 className="text-sm font-semibold text-slate-800 mb-4">Upload Artwork for Each Position</h4>
          <div className="space-y-3">
            {positions.filter(p => p.selected).map(pos => (
              <div key={pos.id} className="bg-slate-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-slate-700">{pos.name}</span>
                  {pos.color && (
                    <span className="text-xs px-2 py-1 bg-white rounded border border-slate-200">
                      Color: {colors.find(c => c.value === pos.color)?.label}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex-1">
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg"
                      onChange={(e) => handleFileUpload(pos.id, e.target.files?.[0] || null)}
                      className="hidden"
                    />
                    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 border-dashed cursor-pointer transition-colors ${
                      pos.artwork
                        ? 'border-teal-500 bg-teal-50 text-teal-700'
                        : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                    }`}>
                      <Upload className="w-4 h-4" />
                      <span className="text-xs font-medium">
                        {pos.artwork ? pos.artwork.name : 'Upload PNG/JPG'}
                      </span>
                    </div>
                  </label>
                  {pos.artwork && (
                    <button
                      type="button"
                      onClick={() => handleFileUpload(pos.id, null)}
                      className="p-2 hover:bg-red-50 rounded-lg text-red-600 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
