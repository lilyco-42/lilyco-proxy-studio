import type { ReactNode } from "react";

export function Table({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`overflow-x-auto rounded-xl border border-slate-800/80 ${className}`}>
      <table className="w-full border-collapse text-left text-xs">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
      {children}
    </thead>
  );
}

export function TableBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-slate-800/70 bg-slate-900/40">{children}</tbody>;
}

export function TableRow({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <tr className={`transition-colors hover:bg-slate-800/45 ${className}`}>{children}</tr>;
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
  return <td className={`px-3.5 py-2.5 text-slate-200 ${className}`}>{children}</td>;
}
