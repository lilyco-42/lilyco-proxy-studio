import type { ReactNode } from "react";

export function Table({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`overflow-x-auto rounded-xl border border-[var(--lyco-sys-outline-card)] ${className}`}
    >
      <table className="w-full border-collapse text-start text-xs">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-[var(--lyco-sys-outline-subtle)] bg-[var(--lyco-sys-surface-container)] text-[11px] font-semibold tracking-wider text-[var(--lyco-sys-on-surface-variant)] uppercase">
      {children}
    </thead>
  );
}

export function TableBody({ children }: { children: ReactNode }) {
  return (
    <tbody className="divide-y divide-[var(--lyco-sys-outline-subtle)] bg-[var(--lyco-sys-surface-elevated)]">
      {children}
    </tbody>
  );
}

export function TableRow({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <tr className={`transition-colors hover:bg-[var(--lyco-sys-hover)] ${className}`}>
      {children}
    </tr>
  );
}

export function TableTh({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <th className={`px-3.5 py-2.5 whitespace-nowrap ${className}`}>{children}</th>;
}

export function TableTd({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <td className={`px-3.5 py-2.5 text-[var(--lyco-sys-on-surface)] ${className}`}>
      {children}
    </td>
  );
}
