'use client';

interface RecentColorsProps {
  colors: string[];
  onSelect: (hex: string) => void;
}

export const RecentColors: React.FC<RecentColorsProps> = ({ colors, onSelect }) => {
  if (colors.length === 0) return null;

  const row1 = colors.slice(0, 8);
  const row2 = colors.slice(8, 16);

  return (
    <>
      <div className='h-px bg-(--border-neutral-light)' />
      <div className='flex flex-col gap-3'>
        <span className='text-xs font-medium text-(--content-neutral-light)'>Recently used</span>
        <div className='flex flex-col gap-2'>
          {[row1, row2].map(
            (row, i) =>
              row.length > 0 && (
                <div key={i} className='flex gap-2'>
                  {row.map((c) => (
                    <button
                      type='button'
                      key={c}
                      className='w-5 h-5 rounded shrink-0 cursor-pointer border border-(--border-neutral-light) hover:ring-2 hover:ring-(--border-primary-default) transition-all'
                      style={{ backgroundColor: c }}
                      onClick={() => onSelect(c)}
                    />
                  ))}
                </div>
              ),
          )}
        </div>
      </div>
    </>
  );
};
