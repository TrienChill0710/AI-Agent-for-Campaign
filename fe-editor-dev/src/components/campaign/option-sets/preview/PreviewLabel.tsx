interface PreviewLabelProps {
  label: string;
  required: boolean;
}

export default function PreviewLabel({ label, required }: PreviewLabelProps) {
  return (
    <span className='flex min-w-0 flex-1 items-center gap-1 t12-medium'>
      <span className='truncate text-(--content-neutral-medium)'>{label}</span>
      {required && <span className='shrink-0 text-(--content-danger-default)'>*</span>}
    </span>
  );
}
