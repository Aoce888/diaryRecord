"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageFromInput, visiblePages } from "@/lib/pagination";
import { cn } from "@/lib/utils";

export function RecordPagination({ page, totalPages, total, loading, onChange }: {
  page: number;
  totalPages: number;
  total: number;
  loading: boolean;
  onChange: (page: number) => void;
}) {
  const [input, setInput] = useState(String(page));
  useEffect(() => setInput(String(page)), [page]);
  const last = Math.max(1, totalPages);
  const inactive = loading || !total;

  return (
    <nav aria-label="日记分页" className="shrink-0 border-t border-pink-100 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4">
        <p className="shrink-0 text-xs text-gray-500" aria-live="polite">
          共 <span className="font-semibold text-gray-700">{total}</span> 条
          <span className="mx-2 text-pink-200">/</span>
          第 {total ? page : 0} / {totalPages} 页
        </p>
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="icon" aria-label="上一页" disabled={inactive || page <= 1} onClick={() => onChange(page - 1)} className="h-9 w-9 rounded-xl text-gray-500 hover:bg-pink-50 hover:text-pink-600">
            <ChevronLeft className="size-4" />
          </Button>
          {visiblePages(page, last).map((item, index) => item === "gap" ? (
            <span key={`gap-${index}`} className="px-1 text-gray-400" aria-hidden="true">…</span>
          ) : (
            <Button key={item} variant="ghost" aria-label={`第 ${item} 页`} aria-current={item === page ? "page" : undefined} disabled={inactive} onClick={() => onChange(item)}
              className={cn("h-9 min-w-9 rounded-xl px-2.5 py-0 text-center text-sm leading-none", item === page ? "bg-gradient-to-r from-pink-500 to-purple-500 font-semibold text-white shadow-sm hover:text-white" : "text-gray-500 hover:bg-pink-50 hover:text-pink-600")}>
              <span className="leading-none">{item}</span>
            </Button>
          ))}
          <Button variant="ghost" size="icon" aria-label="下一页" disabled={inactive || page >= last} onClick={() => onChange(page + 1)} className="h-9 w-9 rounded-xl text-gray-500 hover:bg-pink-50 hover:text-pink-600">
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <form className="flex shrink-0 items-center gap-2 text-xs text-gray-500" onSubmit={event => {
          event.preventDefault();
          const next = pageFromInput(input, last);
          if (next === null) { setInput(String(page)); return; }
          setInput(String(next));
          onChange(next);
        }}>
          <label htmlFor="record-page-jump">跳至</label>
          <Input id="record-page-jump" aria-label="跳转页码" inputMode="numeric" autoComplete="off" value={input} disabled={inactive}
            onChange={event => setInput(event.target.value)} className="h-9 w-14 rounded-xl border-pink-100 bg-white px-1 text-center text-sm tabular-nums" />
          <span>页</span>
          <Button type="submit" variant="outline" aria-label="前往指定页" disabled={inactive} className="h-9 rounded-xl border-pink-100 px-3 py-0 text-pink-600 hover:bg-pink-50">
            前往 <ArrowRight className="size-3.5" />
          </Button>
        </form>
      </div>
    </nav>
  );
}
