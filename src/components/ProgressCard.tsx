interface Props {
  title: string
  value: string | number
  subtitle?: string
}

export default function ProgressCard({ title, value, subtitle }: Props) {
  return (
    <div className="rounded-2xl border border-st-gold/20 bg-white p-4 shadow-sm">
      <p className="text-[11px] font-semibold text-st-muted">{title}</p>
      <p className="mt-1 text-2xl font-extrabold text-st-green">{value}</p>
      {subtitle && <p className="mt-1 text-[10px] text-st-muted">{subtitle}</p>}
    </div>
  )
}
