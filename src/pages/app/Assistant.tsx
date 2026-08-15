import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Loader2, Send } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/i18n/LanguageProvider";
import { ErrorState } from "@/components/common/states";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "What should I check on my crops this week?",
  "My tomato leaves have yellow spots — what could it be?",
  "Is it safe to spray today given the weather?",
];

export default function Assistant() {
  const { t, lang } = useI18n();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || loading) return;
    setError(null);
    setInput("");
    setMessages((m) => [...m, { role: "user", content: message }]);
    setLoading(true);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke("ai-assistant", {
        body: { message, conversationId, language: lang },
      });
      if (fnErr) {
        const ctx = (fnErr as unknown as { context?: Response }).context;
        let msg = "The assistant is unavailable right now. Please retry.";
        try { const parsed = ctx ? await ctx.json() : null; if (parsed?.error) msg = parsed.error; } catch { /* default */ }
        setError(msg);
        return;
      }
      if (data?.error) { setError(data.error); return; }
      setConversationId(data.conversationId ?? conversationId);
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
    } catch {
      setError("Could not reach the assistant. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-3xl flex-col gap-4">
      <header>
        <h1 className="text-2xl font-semibold">{t("assistant.title")}</h1>
        <p className="text-sm text-muted-foreground">Grounded in your farms, crops, scans and recent weather.</p>
      </header>

      <Card className="flex min-h-0 flex-1 flex-col p-4">
        <div className="flex-1 space-y-4 overflow-y-auto pr-1">
          {messages.length === 0 && (
            <div className="space-y-3 py-8 text-center">
              <p className="text-sm text-muted-foreground">Ask anything about your farm. Try one of these:</p>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <Button key={s} variant="outline" size="sm" onClick={() => send(s)}>{s}</Button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-sm",
                m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
                {m.role === "assistant"
                  ? <div className="prose prose-sm max-w-none dark:prose-invert prose-p:my-2 prose-ul:my-2"><ReactMarkdown>{m.content}</ReactMarkdown></div>
                  : m.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
            </div>
          )}
          <div ref={endRef} />
        </div>

        {error && <div className="pt-3"><ErrorState message={error} /></div>}

        <form
          className="mt-3 flex items-end gap-2 border-t pt-3"
          onSubmit={(e) => { e.preventDefault(); send(input); }}
        >
          <Textarea
            rows={2}
            maxLength={4000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder={t("assistant.placeholder")}
            aria-label={t("assistant.placeholder")}
            className="resize-none"
          />
          <Button type="submit" size="icon" disabled={loading || !input.trim()} aria-label="Send message">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </Card>
      <p className="text-xs text-muted-foreground">{t("doctor.disclaimer")}</p>
    </div>
  );
}
