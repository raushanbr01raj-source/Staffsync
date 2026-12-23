export function Avatar({ name = 'User', color = '#4F46E5', size = 'md' }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'lg'
        ? 'h-12 w-12 text-base'
        : size === 'xl'
          ? 'h-16 w-16 text-xl'
          : 'h-10 w-10 text-sm';

  return (
    <div
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-sm`}
      style={{ backgroundColor: color || '#4F46E5' }}
      title={name}
    >
      {initials || 'U'}
    </div>
  );
}
