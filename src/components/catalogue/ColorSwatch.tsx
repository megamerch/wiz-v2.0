interface ColorSwatchProps {
  hex: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  selected?: boolean;
  onClick?: () => void;
}

export default function ColorSwatch({ hex, label, size = 'sm', selected = false, onClick }: ColorSwatchProps) {
  const sizeClasses = {
    sm: 'w-5 h-5',
    md: 'w-7 h-7',
    lg: 'w-9 h-9',
  };

  const isGradient = hex.startsWith('linear-gradient');
  const isLight = !isGradient && isLightColor(hex);

  return (
    <button
      type="button"
      onClick={onClick}
      title={label || ''}
      className={`${sizeClasses[size]} rounded-full shrink-0 transition-all ${
        selected ? 'ring-2 ring-teal-600 ring-offset-2' : 'ring-1 ring-slate-200 hover:ring-slate-400'
      } ${onClick ? 'cursor-pointer' : 'cursor-default'} ${isLight ? 'border border-slate-200' : ''}`}
      style={isGradient ? { background: hex } : { backgroundColor: hex }}
    />
  );
}

function isLightColor(hex: string): boolean {
  const c = hex.replace('#', '');
  if (c.length < 6) return true;
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 200;
}
