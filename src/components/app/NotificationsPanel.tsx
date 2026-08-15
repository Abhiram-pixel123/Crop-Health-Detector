import { Bell } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { formatDate } from "@/lib/farmflow";
import { cn } from "@/lib/utils";

export function NotificationsPanel() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["notifications", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications").select("*")
        .order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data;
    },
  });

  const markRead = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("notifications").update({ read: true }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const unread = (data ?? []).filter((n) => !n.read).length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b px-4 py-3 text-sm font-semibold">Notifications</div>
        <ScrollArea className="max-h-80">
          {isLoading && <p className="p-4 text-sm text-muted-foreground">Loading…</p>}
          {error && <p className="p-4 text-sm text-destructive">Could not load notifications.</p>}
          {!isLoading && !error && (data ?? []).length === 0 && (
            <p className="p-4 text-sm text-muted-foreground">No notifications yet. Alerts about disease risk and weather will appear here.</p>
          )}
          {(data ?? []).map((n) => (
            <button
              key={n.id}
              onClick={() => !n.read && markRead.mutate(n.id)}
              className={cn("block w-full border-b px-4 py-3 text-left last:border-0 hover:bg-muted/60", !n.read && "bg-primary/5")}
            >
              <p className="text-sm font-medium">{n.title}</p>
              {n.message && <p className="mt-0.5 text-xs text-muted-foreground">{n.message}</p>}
              <p className="mt-1 text-[11px] text-muted-foreground">{formatDate(n.created_at)}</p>
            </button>
          ))}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
