import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Send,
  Search,
  ChevronLeft,
  MoreVertical,
  Phone,
  Star,
  CheckCheck,
  Check,
  Image as ImageIcon,
  Paperclip,
  Smile,
  X,
  Archive,
  Trash2,
  Bell,
  BellOff,
  ExternalLink,
  Circle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils.ts";
import { toast } from "sonner";

/* ─────────── Types ─────────── */
type MessageStatus = "sent" | "delivered" | "read";

interface Message {
  id: string;
  text: string;
  fromMe: boolean;
  time: string;
  status: MessageStatus;
  adRef?: { title: string; price: string; image: string };
}

interface Conversation {
  id: string;
  name: string;
  initials: string;
  lastMessage: string;
  time: string;
  unread: number;
  online: boolean;
  muted: boolean;
  adTitle?: string;
  adImage?: string;
  messages: Message[];
}

/* ─────────── Mock data ─────────── */
const CONVERSATIONS: Conversation[] = [
  {
    id: "1",
    name: "خالد المطيري",
    initials: "خ",
    lastMessage: "هل الناقة لا تزال متاحة؟",
    time: "الآن",
    unread: 2,
    online: true,
    muted: false,
    adTitle: "ناقة مجهلة أصيلة – 4 سنوات",
    adImage: "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=100&q=80",
    messages: [
      { id: "m1", text: "السلام عليكم، رأيت إعلانك عن الناقة المجهلة", fromMe: false, time: "10:30", status: "read" },
      { id: "m2", text: "وعليكم السلام، نعم لا تزال متاحة", fromMe: true, time: "10:32", status: "read" },
      { id: "m3", text: "ما هو أفضل سعر يمكنك تقديمه؟", fromMe: false, time: "10:33", status: "read" },
      { id: "m4", text: "السعر المطلوب 28,000 ريال وهو نهائي، الناقة بشهادة صحية معتمدة", fromMe: true, time: "10:35", status: "read" },
      { id: "m5", text: "هل الناقة لا تزال متاحة؟", fromMe: false, time: "الآن", status: "read" },
    ],
  },
  {
    id: "2",
    name: "فهد القحطاني",
    initials: "ف",
    lastMessage: "شكراً، سأتواصل معك غداً",
    time: "أمس",
    unread: 0,
    online: false,
    muted: false,
    adTitle: "حصان عربي أصيل – 3 سنوات",
    adImage: "https://images.unsplash.com/photo-1589923188900-85dae523342b?w=100&q=80",
    messages: [
      { id: "m1", text: "مرحباً، استفسار عن الحصان العربي", fromMe: false, time: "أمس 14:00", status: "read" },
      { id: "m2", text: "أهلاً، تفضل", fromMe: true, time: "أمس 14:05", status: "read" },
      { id: "m3", text: "هل يقبل التجربة؟", fromMe: false, time: "أمس 14:10", status: "read" },
      { id: "m4", text: "نعم بالتأكيد، مرحباً بك في أي وقت", fromMe: true, time: "أمس 14:15", status: "read" },
      { id: "m5", text: "شكراً، سأتواصل معك غداً", fromMe: false, time: "أمس 14:20", status: "read" },
    ],
  },
  {
    id: "3",
    name: "عبدالله الشمري",
    initials: "ع",
    lastMessage: "أنا: شكراً لاهتمامك",
    time: "الإثنين",
    unread: 0,
    online: true,
    muted: true,
    adTitle: "خروف نجدي أصيل",
    adImage: "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=100&q=80",
    messages: [
      { id: "m1", text: "السلام عليكم، هل الخروف لا يزال موجوداً؟", fromMe: false, time: "الإثنين 09:00", status: "read" },
      { id: "m2", text: "وعليكم السلام، نعم", fromMe: true, time: "الإثنين 09:05", status: "read" },
      { id: "m3", text: "غالي شوي، ممكن تخفض؟", fromMe: false, time: "الإثنين 09:10", status: "read" },
      { id: "m4", text: "شكراً لاهتمامك", fromMe: true, time: "الإثنين 09:12", status: "read" },
    ],
  },
  {
    id: "4",
    name: "سعد العنزي",
    initials: "س",
    lastMessage: "متى يمكنني المجيء للمشاهدة؟",
    time: "الأحد",
    unread: 1,
    online: false,
    muted: false,
    adTitle: "جمل وضح نادر",
    adImage: "https://images.unsplash.com/photo-1551730459-92db2a308d6a?w=100&q=80",
    messages: [
      { id: "m1", text: "مرحباً، مهتم بالجمل الوضح", fromMe: false, time: "الأحد 16:00", status: "read" },
      { id: "m2", text: "أهلاً، إيش تبي تعرف عنه؟", fromMe: true, time: "الأحد 16:10", status: "read" },
      { id: "m3", text: "متى يمكنني المجيء للمشاهدة؟", fromMe: false, time: "الأحد 16:15", status: "read" },
    ],
  },
];

/* ─────────── Main ─────────── */
export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>(CONVERSATIONS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const [showChat, setShowChat] = useState(false);

  const selected = conversations.find((c) => c.id === selectedId) ?? null;

  const filtered = conversations.filter(
    (c) =>
      !search ||
      c.name.includes(search) ||
      (c.adTitle ?? "").includes(search)
  );

  const selectConversation = (id: string) => {
    setSelectedId(id);
    setShowChat(true);
    // Mark as read
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unread: 0 } : c))
    );
  };

  const sendMessage = (text: string) => {
    if (!selectedId) return;
    const msg: Message = {
      id: `new-${Date.now()}`,
      text,
      fromMe: true,
      time: "الآن",
      status: "sent",
    };
    setConversations((prev) =>
      prev.map((c) =>
        c.id === selectedId
          ? { ...c, messages: [...c.messages, msg], lastMessage: `أنا: ${text}`, time: "الآن" }
          : c
      )
    );
  };

  const toggleMute = (id: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, muted: !c.muted } : c))
    );
    const conv = conversations.find((c) => c.id === id);
    toast.success(conv?.muted ? "تم إلغاء كتم الإشعارات" : "تم كتم الإشعارات");
  };

  const deleteConversation = (id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (selectedId === id) {
      setSelectedId(null);
      setShowChat(false);
    }
    toast.success("تم حذف المحادثة");
  };

  const totalUnread = conversations.reduce((acc, c) => acc + c.unread, 0);

  return (
    <div className="flex h-[calc(100vh-3.5rem)] bg-background overflow-hidden" dir="rtl">
      {/* ── Sidebar: Conversation List ── */}
      <div
        className={cn(
          "flex flex-col border-l border-border bg-card",
          "w-full md:w-80 lg:w-96 shrink-0",
          "md:flex",
          showChat ? "hidden md:flex" : "flex"
        )}
      >
        {/* Header */}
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

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-muted-foreground text-sm gap-2">
              <Search className="w-8 h-8 opacity-20" />
              لا توجد محادثات
            </div>
          ) : (
            filtered.map((conv) => (
              <ConversationRow
                key={conv.id}
                conv={conv}
                isSelected={selectedId === conv.id}
                onSelect={() => selectConversation(conv.id)}
                onMute={() => toggleMute(conv.id)}
                onDelete={() => deleteConversation(conv.id)}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Chat Panel ── */}
      <div
        className={cn(
          "flex-1 flex flex-col min-w-0",
          showChat ? "flex" : "hidden md:flex"
        )}
      >
        {selected ? (
          <ChatPanel
            conv={selected}
            onSend={sendMessage}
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
function ConversationRow({
  conv,
  isSelected,
  onSelect,
  onMute,
  onDelete,
}: {
  conv: Conversation;
  isSelected: boolean;
  onSelect: () => void;
  onMute: () => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div
      className={cn(
        "relative flex items-center gap-3 px-4 py-3 cursor-pointer border-b border-border/50 transition-colors",
        isSelected ? "bg-primary/10" : "hover:bg-muted/30"
      )}
      onClick={onSelect}
    >
      {/* Avatar */}
      <div className="relative shrink-0">
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary/60 to-primary/20 flex items-center justify-center text-sm font-bold text-primary-foreground">
          {conv.initials}
        </div>
        {conv.online && (
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 border-2 border-card rounded-full" />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span className="font-semibold text-sm text-foreground truncate">
            {conv.name}
            {conv.muted && <BellOff className="inline w-3 h-3 mr-1 text-muted-foreground" />}
          </span>
          <span className="text-[10px] text-muted-foreground shrink-0">{conv.time}</span>
        </div>
        {conv.adTitle && (
          <p className="text-[10px] text-primary/70 truncate">{conv.adTitle}</p>
        )}
        <p className="text-xs text-muted-foreground truncate mt-0.5">{conv.lastMessage}</p>
      </div>

      {/* Unread / Menu */}
      <div className="shrink-0 flex flex-col items-end gap-1">
        {conv.unread > 0 && (
          <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center font-bold">
            {conv.unread}
          </span>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}
          className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>

      {/* Context menu */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
              }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute left-2 top-10 z-20 bg-popover border border-border rounded-xl shadow-xl overflow-hidden w-40"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => { onMute(); setMenuOpen(false); }}
                className="flex items-center gap-2 px-3 py-2.5 w-full text-sm text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                {conv.muted ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                {conv.muted ? "إلغاء الكتم" : "كتم الإشعارات"}
              </button>
              <button
                onClick={() => { toast.info("تم أرشفة المحادثة"); setMenuOpen(false); }}
                className="flex items-center gap-2 px-3 py-2.5 w-full text-sm text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <Archive className="w-4 h-4" />
                أرشفة
              </button>
              <button
                onClick={() => { onDelete(); setMenuOpen(false); }}
                className="flex items-center gap-2 px-3 py-2.5 w-full text-sm text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                حذف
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
  conv,
  onSend,
  onBack,
}: {
  conv: Conversation;
  onSend: (text: string) => void;
  onBack: () => void;
}) {
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const QUICK_REPLIES = [
    "السلام عليكم، هل لا يزال متاحاً؟",
    "كم أقل سعر؟",
    "هل يمكن التوصيل؟",
    "هل معه شهادة صحية؟",
    "متى يمكن المشاهدة؟",
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conv.messages]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setInput("");
    setShowQuickReplies(false);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Group messages by date (simplified)
  const messages = conv.messages;

  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card shrink-0">
        {/* Back (mobile) */}
        <button
          onClick={onBack}
          className="md:hidden text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5 rotate-180" />
        </button>

        {/* Avatar */}
        <div className="relative shrink-0">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/60 to-primary/20 flex items-center justify-center text-sm font-bold text-primary-foreground">
            {conv.initials}
          </div>
          {conv.online && (
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 border-2 border-card rounded-full" />
          )}
        </div>

        {/* Name + status */}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-foreground">{conv.name}</p>
          <p className="text-[10px] text-muted-foreground flex items-center gap-1">
            {conv.online ? (
              <><Circle className="w-2 h-2 fill-green-400 text-green-400" />متصل الآن</>
            ) : (
              "آخر ظهور: اليوم"
            )}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => toast.success("جارٍ الاتصال...")}
            className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <Phone className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate("/seller")}
            className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <Star className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Ad reference banner */}
      {conv.adTitle && (
        <div
          className="flex items-center gap-2 px-4 py-2 bg-primary/5 border-b border-primary/10 cursor-pointer hover:bg-primary/10 transition-colors"
          onClick={() => navigate("/ad/detail")}
        >
          {conv.adImage && (
            <img src={conv.adImage} alt="" className="w-8 h-8 rounded-lg object-cover shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-muted-foreground">الإعلان المرتبط</p>
            <p className="text-xs font-medium text-foreground truncate">{conv.adTitle}</p>
          </div>
          <ExternalLink className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {messages.map((msg, i) => {
          const showTime =
            i === 0 || messages[i - 1].fromMe !== msg.fromMe;
          return (
            <MessageBubble
              key={msg.id}
              msg={msg}
              showAvatar={showTime && !msg.fromMe}
              convInitials={conv.initials}
            />
          );
        })}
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
                onClick={() => {
                  onSend(r);
                  setShowQuickReplies(false);
                }}
                className="text-xs px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full hover:bg-primary/20 transition-colors cursor-pointer"
              >
                {r}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input area */}
      <div className="px-4 py-3 border-t border-border bg-card shrink-0">
        <div className="flex items-end gap-2">
          {/* Left actions */}
          <div className="flex gap-1 pb-1">
            <button
              onClick={() => setShowQuickReplies((v) => !v)}
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer",
                showQuickReplies
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Smile className="w-4 h-4" />
            </button>
            <button
              onClick={() => toast.info("إرفاق ملف — قريباً في تحديث قادم")}
              className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <button
              onClick={() => toast.info("إرسال صورة — قريباً في تحديث قادم")}
              className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Text input */}
          <div className="flex-1 relative">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="اكتب رسالة..."
              className="bg-background border-border pr-3 pl-3 text-sm rounded-2xl"
              dir="rtl"
            />
            {input && (
              <button
                onClick={() => setInput("")}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Send */}
          <Button
            size="sm"
            disabled={!input.trim()}
            onClick={handleSend}
            className="w-9 h-9 p-0 rounded-full bg-primary hover:bg-primary/90 shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ─────────── Message Bubble ─────────── */
function MessageBubble({
  msg,
  showAvatar,
  convInitials,
}: {
  msg: Message;
  showAvatar: boolean;
  convInitials: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex items-end gap-2 mb-1",
        msg.fromMe ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar placeholder for spacing */}
      {!msg.fromMe && (
        <div className="w-6 shrink-0">
          {showAvatar && (
            <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-bold text-primary">
              {convInitials}
            </div>
          )}
        </div>
      )}

      {/* Bubble */}
      <div
        className={cn(
          "max-w-[72%] px-3 py-2 rounded-2xl text-sm leading-relaxed",
          msg.fromMe
            ? "bg-primary text-primary-foreground rounded-tl-sm"
            : "bg-card border border-border text-foreground rounded-tr-sm"
        )}
      >
        {msg.adRef && (
          <div className="mb-1.5 p-1.5 bg-black/20 rounded-lg flex gap-2">
            <img src={msg.adRef.image} alt="" className="w-8 h-8 rounded object-cover" />
            <div>
              <p className="text-[10px] opacity-80">{msg.adRef.title}</p>
              <p className="text-xs font-bold">{msg.adRef.price} ﷼</p>
            </div>
          </div>
        )}
        <span>{msg.text}</span>
        <span
          className={cn(
            "text-[10px] mr-2 opacity-60 inline-flex items-center gap-0.5",
            msg.fromMe ? "text-primary-foreground" : "text-muted-foreground"
          )}
        >
          {msg.time}
          {msg.fromMe && (
            msg.status === "read" ? (
              <CheckCheck className="w-3 h-3 text-blue-300" />
            ) : msg.status === "delivered" ? (
              <CheckCheck className="w-3 h-3" />
            ) : (
              <Check className="w-3 h-3" />
            )
          )}
        </span>
      </div>
    </motion.div>
  );
}

/* ─────────── Empty State ─────────── */
function EmptyChatState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4"
      >
        <Send className="w-9 h-9 text-primary" />
      </motion.div>
      <h3 className="text-lg font-bold text-foreground mb-1">اختر محادثة</h3>
      <p className="text-sm text-muted-foreground max-w-xs">
        اختر إحدى المحادثات من القائمة على اليمين للبدء
      </p>
    </div>
  );
}
