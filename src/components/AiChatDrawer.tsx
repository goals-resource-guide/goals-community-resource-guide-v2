import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  RotateCcw,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { CategoryDef, ResourceItem } from '../types/resource';
import { answerChat, chatPlaces, newChat } from '../utils/chat';
import type { ChatContext, DirectoryFilters, IntentHint } from '../utils/chat';

export type AiDetectedFilters = DirectoryFilters;

interface ChatMessage {
  id: number;
  role: 'assistant' | 'user';
  text: string;
  isUrgentCrisis?: boolean;
  detected?: DirectoryFilters;
  recommendedIds?: number[];
  totalMatches?: number;
  suggestedFollowUps?: string[];
}
interface AiChatDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpen: () => void;
  resourceById: Map<number, ResourceItem>;
  catMap: Map<string, CategoryDef>;
  currentCounty: string;
  currentIncludeStatewide: boolean;
  packetIdSet: Set<number>;
  onToggleSave: (id: number) => void;
  onOpenDetail: (resource: ResourceItem) => void;
  onApplyDetectedFilters: (detected: AiDetectedFilters) => void;
  onOpenCrisis: () => void;
}

const STARTER_QUESTIONS = [
  'I need help getting my birth certificate',
  'Behind on rent and need diapers in Tacoma',
  'Free dental or mental health care in King County on Apple Health',
  'Job training and bus pass help in Snohomish County',
];

export const AiChatDrawer: React.FC<AiChatDrawerProps> = ({
  open,
  onClose,
  onOpen,
  resourceById,
  catMap,
  currentCounty,
  currentIncludeStatewide,
  packetIdSet,
  onToggleSave,
  onOpenDetail,
  onApplyDetectedFilters,
  onOpenCrisis,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const [chatContext, setChatContext] = useState(() => newChat(currentCounty, currentIncludeStatewide));
  const places = useMemo(() => chatPlaces(resourceById.values()), [resourceById]);
  const catalog = useRef({ resourceById, catMap, places });
  catalog.current = { resourceById, catMap, places };
  const pending = useRef<AbortController | null>(null);
  const sequence = useRef(0);
  const modelAvailable = useRef<boolean | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!messages.length) setChatContext(newChat(currentCounty, currentIncludeStatewide));
  }, [currentCounty, currentIncludeStatewide, messages.length]);
  useEffect(() => () => pending.current?.abort(), []);

  // Escape to close + focus input on open
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  // Smooth auto-scroll on new message or loading state
  useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, loading, open]);

  const sendMessage = async (value: string) => {
    const message = value.trim().slice(0, 700);
    if (!message || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    const userId = ++sequence.current;
    setMessages(prior => [...prior, { id: userId, role: 'user', text: message }]);
    setInput('');
    setLoading(true);
    const context: ChatContext = messages.length ? chatContext : newChat(currentCounty, currentIncludeStatewide);
    const answer = (hint?: IntentHint) => {
      const { resourceById: items, catMap: categories, places: locations } = catalog.current;
      return answerChat(message, context, items, categories, locations, hint);
    };
    let result = answer();
    try {
      // Use Gemini for unfamiliar wording. A failed request (including on a static
      // host) leaves a fully usable directory response and conversation context.
      const ambiguous = result.tryInterpreter && !result.total && !result.urgent;
      if (ambiguous && modelAvailable.current === null) {
        const status = await fetch('./api/chat-status', {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(2000)]),
        });
        modelAvailable.current = status.ok && !!status.headers.get('content-type')?.includes('application/json')
          && (await status.json()).available === true;
      }
      if (ambiguous && modelAvailable.current) {
        const res = await fetch('./api/ai-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6500)]),
        });
        if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
          const { hint } = await res.json();
          if (hint && (Array.isArray(hint.categoryIds) || typeof hint.phrase === 'string')) result = answer(hint);
        }
      }
    } catch { /* The local answer also handles offline and missing-key deployments. */ }
    if (controller.signal.aborted || pending.current !== controller) return;
    setMessages(prior => [...prior, {
      id: ++sequence.current, role: 'assistant', text: result.text,
      recommendedIds: result.ids, detected: result.context, totalMatches: result.total,
      suggestedFollowUps: result.suggestions, isUrgentCrisis: result.urgent,
    }]);
    setChatContext(result.context);
    pending.current = null;
    setLoading(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleResetChat = () => {
    pending.current?.abort();
    pending.current = null;
    setLoading(false);
    setMessages([]);
    setInput('');
    setChatContext(newChat(currentCounty, currentIncludeStatewide));
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <>
      {/* Persistent Bottom-Right Launcher Button when drawer is closed */}
      {!open && (
        <div className="no-print fixed bottom-5 right-5 z-40">
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-white bg-[#462269] hover:bg-[#331650] rounded-xl shadow-lg border border-[#331650] transition-transform hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-[#F4E19A] shrink-0" aria-hidden="true" />
            <span>Ask Resource Chat</span>
          </button>
        </div>
      )}

      {/* Slide-Over Conversational Chatbot Drawer */}
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-chat-title"
        >
          <div
            className="fixed inset-0 bg-[#1F1A24]/40 backdrop-blur-[1px]"
            onClick={onClose}
          />

          <div className="relative z-10 w-full max-w-xl bg-[#FAF8F5] h-full flex flex-col shadow-2xl border-l border-[#E4DDD4]">
            {/* Chat Header */}
            <div className="px-5 py-4 bg-white border-b border-[#E4DDD4] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="ai-chat-title"
                  className="font-editorial text-lg sm:text-xl font-medium text-[#1F1A24]"
                >
                  GOALS Resource Assistant
                </h2>
                <p className="text-xs text-[#5C5466] truncate">
                  English or Spanish · {resourceById.size.toLocaleString()} directory listings
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetChat}
                    title="Start new conversation"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#5C5466] hover:text-[#1F1A24] hover:bg-[#F2EDE6] rounded-lg transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>New chat</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close resource chat"
                  className="p-1.5 text-[#5C5466] hover:text-[#1F1A24] rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Active Context Bar (shows what county/topic the chat currently remembers) */}
            {(chatContext.categoryIds.length > 0 || chatContext.searchKeywords) && chatContext.county && messages.length > 0 && (
              <div className="px-5 py-2 bg-[#F4F0EA] border-b border-[#E4DDD4] flex items-center justify-between gap-2 text-xs text-[#5C5466]">
                <span className="truncate">
                  <strong className="text-[#1F1A24]">Context:</strong>{' '}
                  {chatContext.county || 'All Washington'}
                  {chatContext.categoryIds.length > 0 &&
                    ` · ${chatContext.categoryIds
                      .map((id) => catMap.get(id)?.label || id)
                      .slice(0, 3)
                      .join(', ')}`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onApplyDetectedFilters({
                      county: chatContext.county,
                      includeStatewide: chatContext.includeStatewide,
                      categoryIds: chatContext.categoryIds,
                      signals: chatContext.signals,
                      searchKeywords: chatContext.searchKeywords,
                    });
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[#462269] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                  <span>Filter directory</span>
                </button>
              </div>
            )}

            {/* Scrollable Conversation Thread */}
            <div role="log" aria-label="Resource chat" aria-live="polite" className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {/* Welcome State */}
              {messages.length === 0 && (
                <div className="space-y-4">
                  <div className="bg-white border border-[#E4DDD4] rounded-xl p-4 sm:p-5">
                    <p className="text-sm text-[#1F1A24] leading-relaxed">
                      Hi—tell me what kind of help you’re looking for and which Washington county or
                      city you’re in. You can ask follow-up questions like{' '}
                      <span className="text-[#462269] font-medium">“which one is free?”</span>,{' '}
                      <span className="text-[#462269] font-medium">“what do I need to bring?”</span>
                      , or <span className="text-[#462269] font-medium">“switch to Pierce County”</span>.
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#5C5466] mb-2">
                      Try starting with:
                    </p>
                    <div className="space-y-2">
                      {STARTER_QUESTIONS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => sendMessage(q)}
                          className="w-full text-left px-3.5 py-2.5 text-sm bg-white hover:bg-[#F3EDF8] text-[#1F1A24] hover:text-[#462269] border border-[#E4DDD4] hover:border-[#462269]/40 rounded-xl transition-colors cursor-pointer"
                        >
                          “{q}”
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Message History */}
              {messages.map((msg, idx) => {
                const recommended = (msg.recommendedIds || []).map(id => resourceById.get(id)).filter((r): r is ResourceItem => !!r);
                const isLatestAssistant =
                  msg.role === 'assistant' && idx === messages.length - 1;

                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-br-sm bg-[#462269] text-white text-sm leading-relaxed">
                        {msg.text}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="space-y-3">
                    {/* Assistant Bubble */}
                    <div
                      className="max-w-[95%] rounded-2xl rounded-bl-sm p-4 border text-sm leading-relaxed bg-white border-[#E4DDD4] text-[#1F1A24]"
                    >
                      {msg.isUrgentCrisis && (
                        <div className="mb-3 p-3 rounded-lg bg-[#FFF5F7] border border-[#F2D5DC] flex items-start justify-between gap-2.5 text-xs text-[#7A1F38]">
                          <div className="flex items-start gap-2">
                            <ShieldAlert
                              className="w-4 h-4 text-[#9F1239] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>
                              Need immediate support? Open the crisis contacts.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => { onClose(); onOpenCrisis(); }}
                            className="font-semibold text-[#9F1239] underline whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Crisis lines
                          </button>
                        </div>
                      )}

                      <p className="whitespace-pre-line">
                        {msg.text.replace(/\*\*(.*?)\*\*/g, '$1')}
                      </p>

                      {/* Matched Filter Action */}
                      {msg.detected && typeof msg.totalMatches === 'number' && msg.totalMatches > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-[#EFEAE2] flex items-center justify-between gap-2 text-xs text-[#5C5466]">
                          <span className="font-mono tabular-nums">
                            {msg.totalMatches.toLocaleString()} matching{' '}
                            {msg.totalMatches === 1 ? 'listing' : 'listings'}
                            {msg.detected.county ? ` · ${msg.detected.county}` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onApplyDetectedFilters(msg.detected!);
                              onClose();
                            }}
                            className="font-semibold text-[#462269] hover:underline whitespace-nowrap cursor-pointer"
                          >
                            Apply to directory →
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Inline Grounded Resource Cards */}
                    {recommended.length > 0 && (
                      <div className="space-y-2.5 pl-1">
                        {recommended.map((item) => {
                          const isSaved = packetIdSet.has(item.id);
                          const catLabel = catMap.get(item.primary)?.label || item.rawCategory;
                          const areaLabel =
                            item.city && item.city !== 'Multiple Cities'
                              ? `${item.city}, ${item.county}`
                              : item.county;

                          return (
                            <article
                              key={`${msg.id}-${item.id}`}
                              className="bg-white border border-[#E4DDD4] rounded-xl p-3.5"
                            >
                              <div className="flex items-start justify-between gap-2 text-[11px] text-[#5C5466]">
                                <span className="truncate">
                                  <strong className="text-[#462269] font-semibold">
                                    {catLabel}
                                  </strong>
                                  <span className="mx-1.5" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="inline-flex items-center gap-0.5">
                                    <MapPin className="w-3 h-3 inline shrink-0" aria-hidden="true" />
                                    {areaLabel}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onToggleSave(item.id)}
                                  aria-pressed={isSaved}
                                  className={`inline-flex items-center gap-1 font-medium shrink-0 cursor-pointer ${
                                    isSaved
                                      ? 'text-[#462269]'
                                      : 'text-[#5C5466] hover:text-[#462269]'
                                  }`}
                                >
                                  {isSaved ? (
                                    <>
                                      <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>In Packet</span>
                                    </>
                                  ) : (
                                    <>
                                      <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>Save</span>
                                    </>
                                  )}
                                </button>
                              </div>

                              <h3 className="mt-1 font-editorial text-sm sm:text-[15px] font-medium text-[#1F1A24] leading-snug">
                                <button
                                  type="button"
                                  onClick={() => { onClose(); onOpenDetail(item); }}
                                  className="text-left hover:text-[#462269] cursor-pointer"
                                >
                                  {item.name}
                                </button>
                              </h3>

                              {item.details && (
                                <p className="mt-1 text-xs text-[#453D4F] line-clamp-2 leading-relaxed">
                                  {item.details}
                                </p>
                              )}

                              <div className="mt-2.5 pt-2 border-t border-[#EFEAE2] flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-3 min-w-0">
                                  {item.signals.dialablePhone && (
                                    <a
                                      href={`tel:${item.signals.dialablePhone}`}
                                      className="inline-flex items-center gap-1 font-mono tabular-nums font-medium text-[#1F1A24] hover:text-[#462269]"
                                    >
                                      <Phone
                                        className="w-3 h-3 text-[#462269] shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span>{item.phone}</span>
                                    </a>
                                  )}
                                  {/^https?:\/\//i.test(item.website) && (
                                    <a
                                      href={item.website}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-0.5 font-medium text-[#462269] hover:underline"
                                    >
                                      <span>Website</span>
                                      <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                                    </a>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => { onClose(); onOpenDetail(item); }}
                                  className="font-semibold text-[#462269] hover:underline cursor-pointer"
                                >
                                  Full details →
                                </button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}

                    {/* Quick Follow-Up Suggestions (only on latest assistant turn) */}
                    {isLatestAssistant &&
                      !loading &&
                      msg.suggestedFollowUps &&
                      msg.suggestedFollowUps.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {msg.suggestedFollowUps.map((sug) => (
                            <button
                              key={sug}
                              type="button"
                              onClick={() => sendMessage(sug)}
                              className="px-3 py-1.5 text-xs font-medium bg-white hover:bg-[#F3EDF8] text-[#462269] border border-[#DDD5CA] hover:border-[#462269]/45 rounded-lg transition-colors cursor-pointer"
                            >
                              {sug}
                            </button>
                          ))}
                        </div>
                      )}
                  </div>
                );
              })}

              {/* Typing Indicator */}
              {loading && (
                <div className="flex items-center gap-2 text-xs text-[#5C5466] px-1">
                  <Loader2 className="w-4 h-4 animate-spin text-[#462269]" aria-hidden="true" />
                  <span>Checking GOALS Washington catalog…</span>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Sticky Bottom Chat Composer */}
            <form
              onSubmit={handleSubmit}
              className="p-4 bg-white border-t border-[#E4DDD4] flex items-center gap-2"
            >
              <label htmlFor="ai-chat-composer" className="sr-only">
                Ask a question or send a follow-up
              </label>
              <input
                ref={inputRef}
                id="ai-chat-composer"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
                maxLength={700}
                placeholder={
                  messages.length === 0
                    ? 'Ask what service you need and your county or city…'
                    : 'Send a follow-up question or county…'
                }
                className="flex-1 h-11 px-3.5 text-sm bg-[#FAF8F5] border border-[#DDD5CA] rounded-lg text-[#1F1A24] placeholder:text-[#766D80] focus:bg-white disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex items-center justify-center gap-1.5 h-11 px-4 text-sm font-semibold text-white bg-[#462269] hover:bg-[#331650] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
