import Link from "next/link";

// Small shared pieces for the production / subcontractor / supplier screens.
// No hooks here, so they work inside both server and client components.

type IconProps = { className?: string };

const svg = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

// Points left: in an RTL layout that is "forward / open".
export function ChevronIcon({ className }: IconProps) {
  return (
    <svg {...svg} className={className}>
      <path d="m15 6-6 6 6 6" />
    </svg>
  );
}

// Points right: in an RTL layout that is "back".
export function BackIcon({ className }: IconProps) {
  return (
    <svg {...svg} className={className}>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

export function CheckCircleIcon({ className }: IconProps) {
  return (
    <svg {...svg} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </svg>
  );
}

export function AlertIcon({ className }: IconProps) {
  return (
    <svg {...svg} className={className}>
      <path d="M12 3.5 2.8 19.5h18.4L12 3.5Z" />
      <path d="M12 10v4.5" />
      <path d="M12 17.4h.01" />
    </svg>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg {...svg} className={className}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function DownloadIcon({ className }: IconProps) {
  return (
    <svg {...svg} className={className}>
      <path d="M12 4v11" />
      <path d="m7 11 5 5 5-5" />
      <path d="M5 20h14" />
    </svg>
  );
}

export type Tone = "bad" | "warn" | "ok" | "neutral";

const PILL: Record<Tone, string> = {
  bad: "bg-red-600 text-white",
  warn: "bg-amber-400 text-slate-900",
  ok: "bg-green-600 text-white",
  neutral: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
};

// A short status tag. The label always says what the colour means.
export function Pill({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold leading-5 ${PILL[tone]}`}
    >
      {children}
    </span>
  );
}

// The two-button תקין / לא תקין control used on every check. 44px tall so it
// can be hit reliably on the factory floor; pressing the active button again
// clears the choice (handled by the caller).
export function OkNotOk({
  value,
  onChange,
  disabled,
  okLabel = "תקין",
  notOkLabel = "לא תקין",
}: {
  value: "OK" | "NOT_OK" | null;
  onChange: (next: "OK" | "NOT_OK") => void;
  disabled?: boolean;
  okLabel?: string;
  notOkLabel?: string;
}) {
  const base =
    "min-h-11 min-w-[4.75rem] rounded-xl px-4 text-sm font-semibold transition-colors disabled:cursor-default";
  return (
    <div className="flex gap-1.5" role="group">
      <button
        type="button"
        disabled={disabled}
        aria-pressed={value === "OK"}
        onClick={() => onChange("OK")}
        className={`${base} ${
          value === "OK" ? "bg-green-600 text-white" : "bg-slate-100 text-slate-700 enabled:hover:bg-slate-200"
        }`}
      >
        {okLabel}
      </button>
      <button
        type="button"
        disabled={disabled}
        aria-pressed={value === "NOT_OK"}
        onClick={() => onChange("NOT_OK")}
        className={`${base} ${
          value === "NOT_OK" ? "bg-red-600 text-white" : "bg-slate-100 text-slate-700 enabled:hover:bg-slate-200"
        }`}
      >
        {notOkLabel}
      </button>
    </div>
  );
}

// A real switch instead of the browser's small default checkbox.
export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition-colors after:absolute after:right-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:bg-brand peer-checked:after:-translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand"
      />
    </label>
  );
}

// "← back to ..." link shown above a page title.
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="-my-1 inline-flex min-h-9 items-center gap-1.5 self-start text-sm font-medium text-brand hover:underline"
    >
      <BackIcon className="size-4" />
      {children}
    </Link>
  );
}
