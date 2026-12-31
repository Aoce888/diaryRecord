"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StarRating } from "./star-rating";
import { MapPin, CalendarDays, Utensils, Gamepad2, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";

interface VisitCardProps {
  visit: {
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
    creatorAvatar?: string | null;
  };
  currentUser: { id: string; name: string; avatar?: string } | null;
  onDelete?: () => void;
  compact?: boolean;
}

const typeEmoji: Record<string, string> = {
  eating: "🍜",
  playing: "🎮",
};

const typeIcon: Record<string, typeof Utensils> = {
  eating: Utensils,
  playing: Gamepad2,
};

export function VisitCard({ visit, currentUser, onDelete, compact = false }: VisitCardProps) {
  const router = useRouter();
  const [showConfirm, setShowConfirm] = useState(false);
  const TypeIcon = typeIcon[visit.type] || Utensils;
  const emoji = typeEmoji[visit.type] || "📍";

  const isOwner = currentUser?.id === visit.creatorId;

  const handleClick = () => {
    router.push(`/visit/${visit.id}`);
  };

  if (compact) {
    return (
      <Card data-compact="true" role="link" tabIndex={0} aria-label={`查看${visit.name}`} onClick={handleClick}
        onKeyDown={event => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); handleClick(); } }}
        className="group relative grid h-full min-h-0 cursor-pointer grid-rows-[minmax(0,1fr)_4.75rem] gap-0 rounded-2xl border border-pink-100 bg-white p-0 shadow-sm ring-0 transition-shadow hover:border-pink-200 hover:shadow-md focus-visible:outline-2 focus-visible:outline-pink-400 [@media(max-height:680px)]:grid-rows-[minmax(0,1fr)_4rem]">
        <div className="relative min-h-0 overflow-hidden bg-gradient-to-br from-pink-100 to-purple-100">
          {visit.photos.length ? <Image src={visit.photos[0]} alt={visit.name} fill sizes="(min-width: 1200px) 360px, 30vw" className="object-cover transition-transform duration-300 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-5xl">{emoji}</div>}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-2.5 pt-7">
            <h2 className="truncate text-sm font-semibold text-white" title={visit.name}>{visit.name}</h2>
          </div>
          <span className="absolute left-2.5 top-2.5 rounded-lg bg-white/90 px-2 py-1 text-[10px] font-medium text-gray-700 [@media(max-height:680px)]:hidden">{emoji} {visit.type === "eating" ? "美食" : "游玩"}</span>
          {isOwner && onDelete && <button type="button" aria-label={`删除${visit.name}`} onClick={event => { event.stopPropagation(); onDelete(); }} className="absolute right-2.5 top-2.5 flex size-7 items-center justify-center rounded-lg bg-white/90 text-rose-400 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="size-3.5" /></button>}
        </div>
        <CardContent className="min-w-0 px-3 py-2.5 [@media(max-height:680px)]:py-2">
          <div className="flex min-w-0 items-center justify-between gap-2 text-xs">
            <span className="flex min-w-0 items-center gap-1 text-gray-500"><MapPin className="size-3 shrink-0 text-pink-400" /><span className="truncate" title={visit.location}>{visit.location || "未填写地点"}</span></span>
            <span className="max-w-[45%] shrink-0 truncate rounded-md bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700" title={`¥${visit.cost}/人`}>¥{visit.cost}/人</span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <StarRating rating={visit.rating} size={12} />
            <span className="flex items-center gap-1.5 text-[10px] text-gray-400">
              {visit.creatorAvatar && <Image src={visit.creatorAvatar} alt={visit.creatorName} width={18} height={18} sizes="18px" className="size-[18px] rounded-full object-cover" />}
              {format(new Date(visit.date), "MM月dd日", { locale: zhCN })}
            </span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className="group relative cursor-pointer overflow-hidden rounded-2xl border-2 border-pink-100 bg-white/80 pt-0 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-pink-200/50 hover:border-pink-300"
      onClick={handleClick}
    >
      {/* Owner actions */}
      {isOwner && (
        <div className="absolute right-2 top-2 z-10 flex gap-1">
          {showConfirm ? (
            <div
              className="flex items-center gap-1 rounded-full bg-red-500 px-2 py-1 text-xs text-white shadow-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <span>确认?</span>
              <button
                onClick={() => { onDelete?.(); setShowConfirm(false); }}
                className="font-bold hover:underline"
              >
                是
              </button>
              <button onClick={() => setShowConfirm(false)} className="hover:underline">否</button>
            </div>
          ) : (
            <button
              onClick={(e) => { e.stopPropagation(); setShowConfirm(true); }}
              className="rounded-full bg-white/90 p-1.5 text-red-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-500 hover:text-white"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      )}

      {/* Photo or type indicator */}
      {visit.photos.length > 0 ? (
        <div className="relative h-48 w-full overflow-hidden">
          <Image
            src={visit.photos[0]}
            alt={visit.name}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute left-2 top-2 rounded-lg bg-black/50 px-2 py-1">
            <span className="text-sm font-bold text-white drop-shadow">{visit.name}</span>
          </div>
          <div className="absolute right-2 bottom-2 rounded-full bg-white/90 px-2 py-1 text-xs font-medium text-pink-500">
            {emoji} {visit.type === "eating" ? "美食" : "游玩"}
          </div>
        </div>
      ) : (
        <div className="flex h-48 items-center justify-center bg-gradient-to-br from-pink-100 to-purple-100">
          <span className="text-6xl">{emoji}</span>
        </div>
      )}

      <CardContent className="px-4 pb-4 pt-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <MapPin size={12} className="text-pink-400" />
            <span className="line-clamp-1 max-w-[140px]">{visit.location}</span>
          </div>
          <div className="flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5">
            <TypeIcon size={12} className="text-green-500" />
            <span className="text-xs font-medium text-green-600">
              ¥{visit.cost}/人
            </span>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <StarRating rating={visit.rating} size={14} />
          <div className="flex items-center gap-2">
            {visit.tags.length > 0 && (
              <Badge variant="secondary" className="rounded-full bg-pink-50 px-2 py-0 text-xs text-pink-500">
                {visit.tags[0]}
              </Badge>
            )}
            <div className="flex items-center gap-1">
              <Avatar className="h-5 w-5">
                {visit.creatorAvatar && (
                  <AvatarImage src={visit.creatorAvatar} alt={visit.creatorName} className="object-cover" />
                )}
                <AvatarFallback className="bg-gradient-to-br from-pink-400 to-purple-400 text-[8px] font-bold text-white">
                  {visit.creatorName.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs text-gray-400">
                {format(new Date(visit.date), "MM月dd日", { locale: zhCN })}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
