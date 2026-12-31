"use client";

import { apiFetch } from "@/lib/api-client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { VisitCard } from "@/components/visit-card";
import { AddVisitDialog } from "@/components/add-visit-dialog";
import { AuthDialog } from "@/components/auth-dialog";
import { ProfileEditDialog } from "@/components/profile-edit-dialog";
import { Button } from "@/components/ui/button";
import { Plus, Search, Filter, LogIn, LogOut, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import Image from "next/image";
import { toast } from "sonner";
import { RecordPagination } from "@/components/record-pagination";
import { cn } from "@/lib/utils";

interface Visit {
  id: string;
  type: string;
  name: string;
  location: string;
  date: string;
  cost: number;
  rating: number;
  notes?: string;
  tags: string[];
  photos: string[];
  creatorName: string;
  creatorId: string;
}

interface VisitFormData {
  type: string;
  name: string;
  location: string;
  date: Date;
  cost: string;
  rating: number;
  notes: string;
  tags: string[];
  photos: string[];
}

interface UserInfo {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

export default function Home() {
  const router = useRouter();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [userLoading, setUserLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [filterType, setFilterType] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const loadMoreSentinel = useRef<HTMLDivElement | null>(null);
  const loadMoreLock = useRef<number | null>(null);
  const filterRef = useRef("all");
  const [desktop, setDesktop] = useState<boolean | null>(null);
  const [desktopPage, setDesktopPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const requestRef = useRef(0);
  const modeRef = useRef<boolean | null>(null);
  const search = debouncedSearch;

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1200px)");
    const update = () => {
      modeRef.current = media.matches;
      setDesktop(media.matches);
      setDesktopPage(1);
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Auto-open login dialog when redirected with ?login=1
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("login") === "1" && !user) {
      setAuthOpen(true);
      router.replace("/");
    }
  }, [user, router]);

  const fetchUser = useCallback(async () => {
    try {
      const res = await apiFetch("/api/auth/me");
      const data = await res.json();
      setUser(data);
    } catch {
      setUser(null);
    } finally {
      setUserLoading(false);
    }
  }, []);

  const fetchVisits = useCallback(async () => {
    if (desktop === null) return;
    const requestId = ++requestRef.current;
    setLoading(true);
    setLoadingMore(false);
    setLoadMoreError(false);
    try {
      const params = new URLSearchParams();
      if (filterType === "private") params.set("private", "true");
      else if (filterType !== "all") params.set("type", filterType);
      params.set("page", String(desktop ? desktopPage : 1));
      params.set("limit", "9");
      if (search) params.set("q", search);
      const res = await apiFetch(`/api/visits?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "加载失败");
      if (requestId !== requestRef.current) return;
      const pages = data.totalPages || 0;
      if (desktop && desktopPage > Math.max(1, pages)) {
        setDesktopPage(Math.max(1, pages));
        return;
      }
      setVisits(data.visits || []);
      setPage(data.page);
      setTotal(data.total || 0);
      setTotalPages(pages);
      setHasMore(data.page < pages);
    } catch (error) {
      if (requestId === requestRef.current) {
        setVisits([]);
        setTotal(0);
        setTotalPages(0);
        toast.error(error instanceof Error ? error.message : "加载失败，请重试");
      }
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [filterType, desktop, desktopPage, search]);

  useEffect(() => { fetchUser(); }, [fetchUser]);
  useEffect(() => {
    fetchVisits();
    return () => { requestRef.current++; };
  }, [fetchVisits]);
  useEffect(() => { filterRef.current = filterType; }, [filterType]);

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || loadMoreLock.current === requestRef.current || !hasMore || desktop) return;
    loadMoreLock.current = requestRef.current;
    setLoadingMore(true);
    setLoadMoreError(false);
    const targetFilter = filterType;
    const requestId = requestRef.current;
    try {
      const params = new URLSearchParams();
      if (filterType === "private") params.set("private", "true");
      else if (filterType !== "all") params.set("type", filterType);
      params.set("page", String(page + 1));
      params.set("limit", "9");
      if (search) params.set("q", search);
      const res = await apiFetch(`/api/visits?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "加载失败");
      if (filterRef.current !== targetFilter || requestRef.current !== requestId || modeRef.current) return;
      setVisits(prev => {
        const ids = new Set(prev.map(v => v.id));
        return [...prev, ...(data.visits || []).filter((v: Visit) => !ids.has(v.id))];
      });
      setPage(data.page);
      setHasMore(data.page < (data.totalPages || 1));
    } catch {
      if (requestId === requestRef.current) {
        setLoadMoreError(true);
        toast.error("加载失败，请点击重试");
      }
    } finally {
      if (loadMoreLock.current === requestId) loadMoreLock.current = null;
      if (requestId === requestRef.current) setLoadingMore(false);
    }
  }, [loading, loadingMore, hasMore, desktop, filterType, page, search]);

  useEffect(() => {
    if (desktop !== false || loading || loadingMore || loadMoreError || !hasMore || !loadMoreSentinel.current) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) void loadMore();
    }, { rootMargin: "240px 0px" });
    observer.observe(loadMoreSentinel.current);
    return () => observer.disconnect();
  }, [desktop, loading, loadingMore, loadMoreError, hasMore, loadMore]);

  const handleSave = async (data: VisitFormData) => {
    const res = await apiFetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        date: data.date.toISOString(),
      }),
    });
    if (res.ok) {
      if (desktop && desktopPage !== 1) setDesktopPage(1);
      else await fetchVisits();
    } else {
      const err = await res.json();
      throw new Error(err.error || "保存失败");
    }
  };

  const handleOpenAdd = () => {
    setDialogOpen(true);
  };

  const handleDelete = async (visitId: string) => {
    if (!confirm("确定要删除这条记录吗？")) return;
    try {
      const res = await apiFetch(`/api/visits/${visitId}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("删除成功 🗑️");
        fetchVisits();
      } else {
        const err = await res.json();
        toast.error(err.error || "删除失败");
      }
    } catch {
      toast.error("删除失败");
    }
  };

  const handleLogout = async () => {
    await apiFetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setFilterType("all");
    setDesktopPage(1);
    toast.success("已退出");
  };

  const filteredVisits = visits;

  return (
    <div data-layout={desktop ? "paged" : "feed"} className={cn("bg-gradient-to-br from-pink-50 via-white to-purple-50", desktop ? "flex h-dvh flex-col overflow-hidden" : "min-h-screen")}>
      {/* Header */}
      <header className="sticky top-0 z-10 shrink-0 border-b border-pink-100 bg-white/80 backdrop-blur-md">
        <div className={cn("mx-auto flex items-center justify-between px-4 py-3", desktop ? "w-full max-w-6xl" : "max-w-5xl")}>
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="cursor-pointer text-left text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-500 hover:opacity-80 sm:text-2xl"
          >
            🎉 吃喝玩乐日记
          </button>
          <div className="flex items-center gap-2 sm:gap-3">
            {userLoading ? null : user ? (
              <>
                <button
                  onClick={() => setProfileOpen(true)}
                  className="flex items-center gap-2 rounded-xl px-2 py-1 transition-colors hover:bg-pink-50"
                >
                  <Avatar className="h-7 w-7 cursor-pointer sm:h-8 sm:w-8">
                    {user.avatar ? (
                      <Image
                        src={user.avatar}
                        alt={user.name}
                        fill
                        className="rounded-full object-cover"
                      />
                    ) : (
                      <AvatarFallback className="bg-gradient-to-br from-pink-400 to-purple-400 text-xs font-bold text-white">
                        {user.name.charAt(0)}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <span className="hidden text-sm font-medium text-gray-700 sm:inline">
                    {user.name}
                  </span>
                </button>
                <Button
                  onClick={() => setDialogOpen(true)}
                  aria-label="新增记录"
                  className="h-8 gap-1.5 rounded-xl bg-gradient-to-r from-pink-400 to-purple-400 px-3 py-0 text-center font-bold leading-none text-white hover:from-pink-500 hover:to-purple-500"
                  size="sm"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span className="hidden leading-none sm:inline-flex sm:items-center">新增</span>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="rounded-xl text-gray-500 hover:text-red-500"
                >
                  <LogOut size={18} />
                </Button>
              </>
            ) : (
              <Button
                onClick={() => setAuthOpen(true)}
                variant="outline"
                className="rounded-xl border-pink-200 text-pink-500 hover:bg-pink-50"
              >
                <LogIn size={18} className="mr-1" />
                登录
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Filters */}
      <div className={cn("mx-auto w-full shrink-0 px-4", desktop ? "max-w-6xl py-3" : "max-w-5xl py-4")}>
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-pink-300"
            />
            <Input
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); if (desktop) setDesktopPage(1); }}
              placeholder="搜索地点、标签..."
              className="rounded-xl border-pink-200 pl-10 pr-10 focus:border-pink-400"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="清空搜索"
                title="清空搜索"
                onClick={(event) => {
                  setSearchQuery("");
                  setDebouncedSearch("");
                  if (desktop) setDesktopPage(1);
                  event.currentTarget.parentElement?.querySelector("input")?.focus();
                }}
                className="absolute inset-y-0 right-1 flex w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:text-pink-600 focus-visible:outline-2 focus-visible:outline-pink-400"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <Select value={filterType} onValueChange={(v) => { if (v) { setFilterType(v); setDesktopPage(1); } }}>
            <SelectTrigger className="w-[120px] rounded-xl border-pink-200">
              <Filter size={16} className="mr-2 text-pink-400" />
              <SelectValue>{filterType === "all" ? "全部" : filterType === "eating" ? "🍜 美食" : filterType === "playing" ? "🎮 游玩" : "🔒 私密"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部</SelectItem>
              <SelectItem value="eating">🍜 美食</SelectItem>
              <SelectItem value="playing">🎮 游玩</SelectItem>
              <SelectItem value="private">🔒 私密</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Visit Cards */}
      <main aria-busy={loading} className={cn("mx-auto w-full px-4", desktop ? "min-h-0 max-w-6xl flex-1 pb-3" : "max-w-5xl pb-20")}>
        {loading ? (
          <div className={cn("flex items-center justify-center", desktop ? "h-full" : "py-20")}>
            <div className="text-4xl animate-bounce">🍜</div>
          </div>
        ) : filteredVisits.length === 0 ? (
          <div className={cn("flex flex-col items-center justify-center text-center", desktop ? "h-full" : "py-20")}>
            <div className="mb-4 text-6xl">📝</div>
            <p className="text-lg text-gray-400">{searchQuery ? "没有找到匹配的记录，试试其他关键词" : user ? "还没有记录，点击「新增」开始记录吧！" : "还没有记录，登录后开始记录吧！"}</p>
          </div>
        ) : (
          <>
            <div data-slot="visit-grid" className={cn("grid", desktop ? "h-full min-h-0 grid-cols-3 grid-rows-3 gap-3" : "gap-4 min-[600px]:grid-cols-2")}>
              {filteredVisits.map((visit) => (
                <VisitCard
                  key={visit.id}
                  visit={visit}
                  currentUser={user}
                  compact={desktop === true}
                  onDelete={visit.creatorId === user?.id ? () => handleDelete(visit.id) : undefined}
                />
              ))}
            </div>
            {!desktop && <div ref={loadMoreSentinel} className="mt-8 flex justify-center pb-4" aria-live="polite">
              {hasMore ? (
                <Button
                  onClick={loadMore}
                  disabled={loadingMore}
                  variant="outline"
                  className="rounded-xl border-pink-200 text-pink-500 hover:bg-pink-50"
                >
                  {loadingMore ? "加载中..." : loadMoreError ? "加载失败，点击重试" : "加载更多"}
                </Button>
              ) : (
                <p className="text-sm text-gray-400">已经到底啦~</p>
              )}
            </div>}
          </>
        )}
      </main>

      {desktop && <RecordPagination page={desktopPage} totalPages={totalPages} total={total} loading={loading} onChange={setDesktopPage} />}

      {/* Add Dialog */}
      <AddVisitDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={handleSave}
        userId={user?.id}
      />

      {/* Auth Dialog */}
      <AuthDialog
        open={authOpen}
        onOpenChange={setAuthOpen}
        onAuthSuccess={(u) => setUser(u)}
      />

      {/* Profile Edit Dialog */}
      {user && (
        <ProfileEditDialog
          open={profileOpen}
          onOpenChange={setProfileOpen}
          currentUser={user}
          onUpdate={(u) => setUser(u)}
        />
      )}
    </div>
  );
}
