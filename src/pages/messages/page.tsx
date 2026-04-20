import { useState, useRef, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Send,
  Search,
  ChevronLeft,
  MoreVertical,
  CheckCheck,
  Check,
  Smile,
  X,
  Trash2,
  Bell,
  BellOff,
  ExternalLink,
  Circle,
  MessageSquare,
  Plus,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils.ts";
import { toast } from "sonner";
import { useQuery, useMutation } from "convex/react";
import { Authenticated, Unauthenticated } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.js";
import { SignInButton } from "@/components/ui/signin.tsx";

/* ─────────── Main ─────────── */
export default function MessagesPage() {
  return (
    <>
      <Unauthenticated>
        <div className="flex flex-col items-center justify-center h-[60vh] gap-4" dir="rtl">
          <MessageSquare className="w-12 h-12 text-primary/40" />
          <p className="text-muted-foreground">يجب تسجيل الدخول لعرض الرسائل</p>
          <SignInButton />
        </div>
      </Unauthenticated>
      <Authenticated>
        <MessagesInner />
      </Authenticated>
    </>
  );
}

function MessagesInner() {
  const [searchParams] = useSearchParams();
  const initialConvId = searchParams.get("conv") as Id<"conversations"> | null;

  const [selectedId, setSelectedId] = useState<Id<"conversations"> | null>(initialConvId);
  const [search, setSearch] = useState("");
  const [showChat, setShowChat] = useState(!!initialConvId);
  const [mutedIds, setMutedIds] = useState<Set<string>>(new Set());

  const conversations = useQuery(api.chat.listConversations, {});
  const markAsRead = useMutation(api.chat.markAsRead);
  const deleteConv = useMutation(api.chat.deleteConversation);

  // Auto-select conversation from URL param once data loads
  useEffect(() => {
    if (initialConvId && conversations !== undefined) {
      const found = conversations.find((c) => c._id === initialConvId);
      if (found) {
        setSelectedId(found._id);
        setShowChat(true);
        markAsRead({ conversationId: found._id }).catch(console.error);
      }
    }
  }, [initialConvId, conversations, markAsRead]);

  const filtered = (conversations ?? []).filter(
    (c) =>
      !search ||
      (c.otherUser?.name ?? "").includes(search) ||
      (c.adTitle ?? "").includes(search)
  );

  const totalUnread = (conversations ?? []).reduce((acc, c) => acc + (c.unread ?? 0), 0);

  const selectConversation = (id: Id<"conversations">) => {
    setSelectedId(id);
    setShowChat(true);
    markAsRead({ conversationId: id }).catch(console.error);
  };

  const toggleMute = (id: string) => {
    setMutedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        toast.success("تم إلغاء كتم الإشعارات");
      } else {
        next.add(id);
        toast.success("تم كتم الإشعارات");
      }
      return next;
    });
  };

  const handleDelete = async (id: Id<"conversations">) => {
    await deleteConv({ conversationId: id });
    if (selectedId === id) {
      setSelectedId(null);
      setShowChat(false);
    }
    toast.success("تم حذف المحادثة");
  };

  return (
    <div className="flex h-[calc(100vh-3.5rem)] bg-background overflow-hidden" dir="rtl">
      {/* ── Sidebar ── */}
      <div
        className={cn(
          "flex flex-col border-l border-border bg-card",
          "w-full md:w-80 lg:w-96 shrink-0",
          showChat ? "hidden md:flex" : "flex"
        )}
      >
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
              الرسائل
              {totalUnread > 0 && (
                <Badge className="bg-primary text-primary-foreground text-xs px-1.5 py-0">
                  {totalUnread}
                </Badge>
              )}
            </h1>
            <button
              title="محادثة جديدة"
              onClick={() => toast.info("أرسل رسالة من صفحة إعلان للبدء")}
              className="w-8 h-8 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center text-primary transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="ابحث في المحادثات..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-background border-border pr-9 text-sm"
              dir="rtl"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversations === undefined ? (
            <div className="space-y-1 p-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-muted-foreground text-sm gap-2">
              <MessageSquare className="w-8 h-8 opacity-20" />
              {search ? "لا توجد نتائج" : "لا توجد محادثات بعد"}
              {!search && (
                <p className="text-xs text-muted-foreground/70 max-w-[180px] text-center">
                  ابدأ محادثة من صفحة أي إعلان
                </p>
              )}
            </div>
          ) : (
            filtered.map((conv) => (
              <ConversationRow
                key={conv._id}
                conv={conv}
                isSelected={selectedId === conv._id}
                isMuted={mutedIds.has(conv._id)}
                onSelect={() => selectConversation(conv._id)}
                onMute={() => toggleMute(conv._id)}
                onDelete={() => void handleDelete(conv._id)}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Chat Panel ── */}
      <div className={cn("flex-1 flex flex-col min-w-0", showChat ? "flex" : "hidden md:flex")}>
        {selectedId ? (
          <ChatPanel
            conversationId={selectedId}
            conversation={(conversations ?? []).find((c) => c._id === selectedId) ?? null}
            onBack={() => setShowChat(false)}
          />
        ) : (
          <EmptyChatState />
        )}
      </div>
    </div>
  );
}

/* ─────────── Conversation Row ─────────── */
type ConvItem = {
  _id: Id<"conversations">;
  otherUser: { _id: Id<"users">; name: string; email?: string } | null;
  adTitle?: string;
  adImage?: string;
  lastMessage?: string;
  lastMessageAt?: string;
  unread: number;
};

function ConversationRow({
  conv,
  isSelected,
  isMuted,
  onSelect,
  onMute,
  onDelete,
}: {
  conv: ConvItem;
  isSelected: boolean;
  isMuted: boolean;
  onSelect: () => void;
  onMute: () => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const initials = (conv.otherUser?.name ?? "م").charAt(0);

  const timeLabel = conv.lastMessageAt
    ? new Date(conv.lastMessageAt).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })
    : "";

  return (
    <div
      className={cn(
        "relative flex items-center gap-3 px-4 py-3 cursor-pointer border-b border-border/50 transition-colors",
        isSelected ? "bg-primary/10" : "hover:bg-muted/30"
      )}
      onClick={onSelect}
    >
      <div className="relative shrink-0">
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary/60 to-primary/20 flex items-center justify-center text-sm font-bold text-primary-foreground">
          {initials}
        </div>
        {conv.unread > 0 && !isMuted && (
          <span className="absolute -top-0.5 -left-0.5 w-3 h-3 bg-primary rounded-full border-2 border-card" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span className={cn("text-sm truncate", conv.unread > 0 ? "font-bold text-foreground" : "font-semibold text-foreground")}>
            {conv.otherUser?.name ?? "مستخدم"}
            {isMuted && <BellOff className="inline w-3 h-3 mr-1 text-muted-foreground" />}
          </span>
          <span className="text-[10px] text-muted-foreground shrink-0">{timeLabel}</span>
        </div>
        {conv.adTitle && (
          <p className="text-[10px] text-primary/70 truncate">{conv.adTitle}</p>
        )}
        <p className={cn("text-xs truncate mt-0.5", conv.unread > 0 ? "text-foreground font-medium" : "text-muted-foreground")}>
          {conv.lastMessage ?? "ابدأ المحادثة..."}
        </p>
      </div>

      <div className="shrink-0 flex flex-col items-end gap-1">
        {conv.unread > 0 && (
          <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center font-bold">
            {conv.unread}
          </span>
        )}
        <button
          onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v); }}
          className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={(e) => { e.stopPropagation(); setMenuOpen(false); }} />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute left-2 top-10 z-20 bg-popover border border-border rounded-xl shadow-xl overflow-hidden w-44"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => { onMute(); setMenuOpen(false); }}
                className="flex items-center gap-2 px-3 py-2.5 w-full text-sm text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                {isMuted ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                {isMuted ? "إلغاء الكتم" : "كتم الإشعارات"}
              </button>
              <button
                onClick={() => { onDelete(); setMenuOpen(false); }}
                className="flex items-center gap-2 px-3 py-2.5 w-full text-sm text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                حذف المحادثة
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────── Chat Panel ─────────── */
function ChatPanel({
  conversationId,
  conversation,
  onBack,
}: {
  conversationId: Id<"conversations">;
  conversation: ConvItem | null;
  onBack: () => void;
}) {
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const messages = useQuery(api.chat.getMessages, { conversationId });
  const sendMessageMut = useMutation(api.chat.sendMessage);
  const markAsRead = useMutation(api.chat.markAsRead);

  const QUICK_REPLIES = [
    "السلام عليكم، هل لا يزال متاحاً؟",
    "كم أقل سعر؟",
    "هل يمكن التوصيل؟",
    "هل معه شهادة صحية؟",
    "متى يمكن المشاهدة؟",
    "سأتواصل معك قريباً",
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    markAsRead({ conversationId }).catch(console.error);
  }, [conversationId, markAsRead]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput("");
    setShowQuickReplies(false);
    try {
      await sendMessageMut({ conversationId, text: trimmed });
    } catch {
      toast.error("فشل إرسال الرسالة");
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const otherName = conversation?.otherUser?.name ?? "مستخدم";
  const initials = otherName.charAt(0);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card shrink-0">
        <button onClick={onBack} className="md:hidden text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
          <ChevronLeft className="w-5 h-5 rotate-180" />
        </button>

        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/60 to-primary/20 flex items-center justify-center text-sm font-bold text-primary-foreground shrink-0">
          {initials}
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-foreground">{otherName}</p>
          <p className="text-[10px] text-muted-foreground flex items-center gap-1">
            <Circle className="w-2 h-2 fill-green-400 text-green-400" />
            متصل الآن
          </p>
        </div>
      </div>

      {/* Ad reference */}
      {conversation?.adTitle && (
        <div
          className="flex items-center gap-2 px-4 py-2 bg-primary/5 border-b border-primary/10 cursor-pointer hover:bg-primary/10 transition-colors"
          onClick={() => navigate("/classifieds")}
        >
          {conversation.adImage && (
            <img src={conversation.adImage} alt="" className="w-8 h-8 rounded-lg object-cover shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-muted-foreground">الإعلان المرتبط</p>
            <p className="text-xs font-medium text-foreground truncate">{conversation.adTitle}</p>
          </div>
          <ExternalLink className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {messages === undefined ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className={cn("flex", i % 2 === 0 ? "justify-end" : "justify-start")}>
                <Skeleton className="h-10 w-48 rounded-2xl" />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-sm gap-3">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <MessageSquare className="w-7 h-7 text-primary/40" />
            </div>
            <div className="text-center">
              <p className="font-medium text-foreground">ابدأ المحادثة</p>
              <p className="text-xs text-muted-foreground mt-1">أرسل رسالتك الأولى لـ {otherName}</p>
            </div>
            <div className="flex flex-wrap gap-1.5 justify-center max-w-xs">
              {QUICK_REPLIES.slice(0, 3).map((r) => (
                <button
                  key={r}
                  onClick={() => { void sendMessageMut({ conversationId, text: r }); }}
                  className="text-xs px-3 py-1.5 bg-primary/10 text-primary border border-primary/20 rounded-full hover:bg-primary/20 transition-colors cursor-pointer"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, i) => {
            const prev = messages[i - 1];
            const showAvatar = !prev || prev.fromMe !== msg.fromMe;
            const showTime = !prev || (new Date(msg.createdAt).getTime() - new Date(prev.createdAt).getTime()) > 5 * 60 * 1000;
            return (
              <MessageBubble
                key={msg._id}
                msg={msg}
                showAvatar={showAvatar && !msg.fromMe}
                showTime={showTime}
                convInitials={initials}
              />
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick replies */}
      <AnimatePresence>
        {showQuickReplies && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="px-4 pb-2 flex flex-wrap gap-1.5"
          >
            {QUICK_REPLIES.map((r) => (
              <button
                key={r}
                onClick={async () => {
                  setShowQuickReplies(false);
                  await sendMessageMut({ conversationId, text: r });
                }}
                className="text-xs px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full hover:bg-primary/20 transition-colors cursor-pointer"
              >
                {r}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input */}
      <div className="px-4 py-3 border-t border-border bg-card shrink-0">
        <div className="flex items-end gap-2">
          <button
            onClick={() => setShowQuickReplies((v) => !v)}
            className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 mb-0.5",
              showQuickReplies ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Smile className="w-4 h-4" />
          </button>

          <div className="flex-1 relative">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="اكتب رسالة..."
              className="bg-background border-border pr-3 pl-8 text-sm rounded-2xl"
              dir="rtl"
            />
            {input && (
              <button
                onClick={() => { setInput(""); inputRef.current?.focus(); }}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <Button
            size="sm"
            disabled={!input.trim()}
            onClick={() => void handleSend()}
            className="w-9 h-9 p-0 rounded-full bg-primary hover:bg-primary/90 shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ─────────── Message Bubble ─────────── */
type MsgItem = {
  _id: Id<"messages">;
  text: string;
  fromMe: boolean;
  createdAt: string;
  status: "sent" | "delivered" | "read";
  senderName: string;
};

function MessageBubble({
  msg,
  showAvatar,
  showTime,
  convInitials,
}: {
  msg: MsgItem;
  showAvatar: boolean;
  showTime: boolean;
  convInitials: string;
}) {
  const timeLabel = new Date(msg.createdAt).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" });

  return (
    <div>
      {showTime && (
        <div className="text-center my-2">
          <span className="text-[10px] text-muted-foreground bg-muted px-2.5 py-0.5 rounded-full">
            {new Date(msg.createdAt).toLocaleDateString("ar-SA", { weekday: "long", hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
      )}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn("flex items-end gap-2 mb-1", msg.fromMe ? "flex-row-reverse" : "flex-row")}
      >
        {!msg.fromMe && (
          <div className="w-6 shrink-0">
            {showAvatar && (
              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-bold text-primary">
                {convInitials}
              </div>
            )}
          </div>
        )}

        <div
          className={cn(
            "max-w-[72%] px-3 py-2 rounded-2xl text-sm leading-relaxed break-words",
            msg.fromMe
              ? "bg-primary text-primary-foreground rounded-tl-sm"
              : "bg-card border border-border text-foreground rounded-tr-sm"
          )}
        >
          <span>{msg.text}</span>
          <span className={cn(
            "text-[10px] mr-2 opacity-60 inline-flex items-center gap-0.5 float-left mt-0.5",
            msg.fromMe ? "text-primary-foreground" : "text-muted-foreground"
          )}>
            {timeLabel}
            {msg.fromMe && (
              msg.status === "read" ? <CheckCheck className="w-3 h-3 text-blue-300" /> :
              msg.status === "delivered" ? <CheckCheck className="w-3 h-3" /> :
              <Check className="w-3 h-3" />
            )}
          </span>
        </div>
      </motion.div>
    </div>
  );
}

/* ─────────── Empty State ─────────── */
function EmptyChatState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center p-8" dir="rtl">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4"
      >
        <MessageSquare className="w-9 h-9 text-primary" />
      </motion.div>
      <h3 className="text-lg font-bold text-foreground mb-1">رسائلك</h3>
      <p className="text-sm text-muted-foreground max-w-xs">
        اختر محادثة من القائمة على اليمين، أو ابدأ محادثة جديدة من صفحة أي إعلان
      </p>
    </div>
  );
}
