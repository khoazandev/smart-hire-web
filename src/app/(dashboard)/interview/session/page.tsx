"use client";

import { ChatBubble,TypingIndicator } from "@/features/interview/components/ChatBubble";
import { useCreateInterview } from "@/features/interview/hooks/useInterviewService";
import type { ChatMessage,InterviewQuestion } from "@/features/interview/types/interview-ui-types";
import { mockInterviewQuestions } from "@/features/interview/types/mock-questions";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/utils/cn";
import { AnimatePresence,motion } from "framer-motion";
import {
ArrowLeft,
BrainCircuit,
CheckCircle2,
Clock,
Lightbulb,
MessageSquare,
Send,
} from "lucide-react";
import Link from "next/link";
import { useCallback,useEffect,useMemo,useRef,useState } from "react";

export default function InterviewSessionPage() {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState("");
    const [currentQIndex, setCurrentQIndex] = useState(0);
    const [isTyping, setIsTyping] = useState(false);
    const [isComplete, setIsComplete] = useState(false);
    const [showHint, setShowHint] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const { mutate: createInterview } = useCreateInterview();
    const hasCreatedRef = useRef(false);
    const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

    const scheduleTimer = useCallback((fn: () => void, ms: number) => {
        const id = setTimeout(() => {
            timersRef.current = timersRef.current.filter((t) => t !== id);
            fn();
        }, ms);
        timersRef.current.push(id);
        return id;
    }, []);

    useEffect(() => {
        return () => {
            timersRef.current.forEach((id) => clearTimeout(id));
            timersRef.current = [];
        };
    }, []);

    const currentQuestion = useMemo(
        () => mockInterviewQuestions[currentQIndex] ?? null,
        [currentQIndex]
    );

    const progress = useMemo(() => {
        if (isComplete) return 100;
        return mockInterviewQuestions.length > 0
            ? Math.round((currentQIndex / mockInterviewQuestions.length) * 100)
            : 0;
    }, [currentQIndex, isComplete]);

    // Auto-scroll to bottom
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isTyping]);

    // Create interview record in backend on mount only when a valid numeric applicationId is provided
    useEffect(() => {
        if (hasCreatedRef.current) return;
        hasCreatedRef.current = true;

        const params = new URLSearchParams(window.location.search);
        const cvId = params.get("cv");
        const jobId = params.get("job");
        const appIdParam = params.get("applicationId");
        const parsedAppId = appIdParam ? Number(appIdParam) : NaN;

        if (cvId && jobId && Number.isInteger(parsedAppId) && parsedAppId > 0) {
            createInterview({
                applicationId: parsedAppId,
                roomName: `AI Interview - CV:${cvId} Job:${jobId}`,
                scheduledAt: new Date().toISOString(),
                durationMinutes: 30,
                note: `AI mock interview session. CV: ${cvId}, Job: ${jobId}`,
            }).catch(() => {
                // Silently fail — interview can proceed even without backend record
            });
        }
    }, [createInterview]);

    // Push AI question as a chat message with typing delay
    const pushAIQuestion = useCallback(
        (question: InterviewQuestion | undefined) => {
            if (!question) return;
            setIsTyping(true);
            setShowHint(false);

            const delay = 800 + Math.random() * 800;
            scheduleTimer(() => {
                setMessages((prev) => [
                    ...prev,
                    {
                        id: `ai-${question.id}`,
                        role: "ai",
                        content: question.question,
                        timestamp: new Date(),
                        category: question.category,
                    },
                ]);
                setIsTyping(false);
                inputRef.current?.focus();
            }, delay);
        },
        [scheduleTimer]
    );

    // Send first question on mount
    useEffect(() => {
        if (mockInterviewQuestions.length === 0) return;
        const timer = scheduleTimer(() => {
            pushAIQuestion(mockInterviewQuestions[0]);
        }, 600);
        return () => clearTimeout(timer);
    }, [pushAIQuestion, scheduleTimer]);

    const handleSend = () => {
        const trimmed = input.trim();
        if (!trimmed || isTyping || isComplete || mockInterviewQuestions.length === 0) return;

        setMessages((prev) => [
            ...prev,
            {
                id: `user-${Date.now()}`,
                role: "user",
                content: trimmed,
                timestamp: new Date(),
            },
        ]);
        setInput("");
        if (inputRef.current) {
            inputRef.current.style.height = "auto";
        }

        const nextIndex = currentQIndex + 1;
        if (nextIndex < mockInterviewQuestions.length) {
            setCurrentQIndex(nextIndex);
            pushAIQuestion(mockInterviewQuestions[nextIndex]);
        } else {
            setIsTyping(true);
            scheduleTimer(() => {
                setMessages((prev) => [
                    ...prev,
                    {
                        id: "ai-complete",
                        role: "ai",
                        content:
                            "Buổi phỏng vấn đã kết thúc! Cảm ơn bạn đã tham gia. AI đang phân tích câu trả lời của bạn và sẽ đưa ra đánh giá chi tiết. 🎉",
                        timestamp: new Date(),
                        category: "closing",
                    },
                ]);
                setIsTyping(false);
                setIsComplete(true);
            }, 1200);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <section className="relative z-10 flex flex-col h-screen">
            {/* Top Bar */}
            <div className="sticky top-0 z-20 bg-white/90 dark:bg-[#141A21]/90 backdrop-blur-xl border-b border-slate-100 dark:border-white/[0.08]">
                <div className="mx-auto max-w-3xl px-4 sm:px-6">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center gap-3">
                            <Link
                                href="/interview/setup"
                                aria-label="Quay lại thiết lập phỏng vấn"
                                className="w-10 h-10 rounded-full bg-slate-50 dark:bg-white/[0.06] hover:bg-slate-100 dark:hover:bg-white/[0.1] flex items-center justify-center transition-colors"
                            >
                                <ArrowLeft className="w-5 h-5 text-[#637381] dark:text-[#C4CDD5]" />
                            </Link>
                            <div>
                                <h1 className="text-xl font-bold text-[#1C252E] dark:text-white flex items-center gap-2">
                                    <BrainCircuit className="w-6 h-6 text-[#22c55e]" />
                                    AI Interview
                                </h1>
                                <p className="text-sm text-slate-400 dark:text-[#637381]">
                                    Câu {Math.min(currentQIndex + 1, mockInterviewQuestions.length)}/{mockInterviewQuestions.length}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5 text-base text-slate-400 dark:text-[#637381]">
                                <Clock className="w-4 h-4" />
                                <span>{messages.filter((m) => m.role === "user").length} trả lời</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-base text-slate-400 dark:text-[#637381]">
                                <MessageSquare className="w-4 h-4" />
                                <span>{progress}%</span>
                            </div>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="h-1.5 bg-slate-100 dark:bg-white/[0.06] rounded-full -mt-0.5 mb-0.5 overflow-hidden">
                        <motion.div
                            className="h-full bg-gradient-to-r from-[#22c55e] to-[#10b981] rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                        />
                    </div>
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto">
                <div className="mx-auto max-w-3xl px-4 sm:px-6 py-6 space-y-4">
                    <AnimatePresence>
                        {messages.map((msg) => (
                            <ChatBubble key={msg.id} message={msg} />
                        ))}
                    </AnimatePresence>

                    {isTyping && <TypingIndicator />}

                    {/* Completion Card */}
                    {isComplete && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-gradient-to-br from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/10 border border-emerald-100 dark:border-emerald-800/30 rounded-2xl p-6 mt-4"
                        >
                            <div className="flex items-center gap-2 mb-3">
                                <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                                <h3 className="text-lg font-bold text-emerald-800 dark:text-emerald-400">Phỏng vấn hoàn tất!</h3>
                            </div>
                            <p className="text-base text-emerald-600 dark:text-emerald-400/80 mb-4">
                                Bạn đã trả lời {messages.filter((m) => m.role === "user").length} câu hỏi.
                                Kết quả đánh giá sẽ có sẵn trong phần Kết quả phỏng vấn.
                            </p>
                            <div className="flex gap-2">
                                <Link href="/interview/setup">
                                    <Button variant="ghost" size="sm" className="rounded-full text-base px-5 py-2 cursor-pointer">
                                        Phỏng vấn lại
                                    </Button>
                                </Link>
                                <Link href="/interview/result">
                                    <Button size="sm" className="rounded-full text-base px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer">
                                        Xem đánh giá AI
                                    </Button>
                                </Link>
                            </div>
                        </motion.div>
                    )}

                    <div ref={chatEndRef} />
                </div>
            </div>

            {/* Hint Banner */}
            <AnimatePresence>
                {showHint && currentQuestion?.hint && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-amber-50 dark:bg-amber-900/10 border-t border-amber-100 dark:border-amber-800/30"
                    >
                        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-2.5 flex items-start gap-2">
                            <Lightbulb className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
                            <p className="text-base text-amber-700 dark:text-amber-400">{currentQuestion.hint}</p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Input Area */}
            <div className="sticky bottom-0 bg-white/90 dark:bg-[#141A21]/90 backdrop-blur-xl border-t border-slate-100 dark:border-white/[0.08]">
                <div className="mx-auto max-w-3xl px-4 sm:px-6 py-4">
                    {!isComplete ? (
                        <div className="flex items-end gap-3">
                            {currentQuestion?.hint && (
                                <button
                                    type="button"
                                    onClick={() => setShowHint(!showHint)}
                                    aria-label="Xem gợi ý"
                                    aria-expanded={showHint}
                                    className={cn(
                                        "w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer",
                                        showHint
                                            ? "bg-amber-100 text-amber-600"
                                            : "bg-slate-100 dark:bg-white/[0.06] text-slate-400 dark:text-[#637381] hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:text-amber-500"
                                    )}
                                    title="Xem gợi ý"
                                >
                                    <Lightbulb className="w-5 h-5" />
                                </button>
                            )}

                            <div className="flex-1 relative">
                                <textarea
                                    ref={inputRef}
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder={isTyping ? "AI đang suy nghĩ..." : "Nhập câu trả lời..."}
                                    disabled={isTyping}
                                    rows={1}
                                    className={cn(
                                        "w-full resize-none rounded-2xl border border-[rgba(145,158,171,0.2)] dark:border-white/[0.08] bg-white dark:bg-[#1C252E] px-5 py-3.5 pr-14",
                                        "text-lg text-[#1C252E] dark:text-white placeholder:text-[#919EAB] dark:placeholder:text-[#637381]",
                                        "focus:outline-none focus:ring-2 focus:ring-[#22c55e]/30 focus:border-[#22c55e]",
                                        "transition-all max-h-32 shadow-sm",
                                        "disabled:opacity-50"
                                    )}
                                    style={{ minHeight: "52px" }}
                                    onInput={(e) => {
                                        const target = e.target as HTMLTextAreaElement;
                                        target.style.height = "auto";
                                        target.style.height = Math.min(target.scrollHeight, 128) + "px";
                                    }}
                                />

                                <button
                                    type="button"
                                    onClick={handleSend}
                                    aria-label="Gửi câu trả lời"
                                    disabled={!input.trim() || isTyping || mockInterviewQuestions.length === 0}
                                    className={cn(
                                        "absolute right-2.5 bottom-2 w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer",
                                        input.trim() && !isTyping
                                            ? "bg-[#22c55e] text-white shadow-md shadow-[#22c55e]/20 hover:bg-[#16a34a] hover:scale-105"
                                            : "bg-[rgba(145,158,171,0.12)] dark:bg-white/[0.06] text-[#637381] dark:text-[#919EAB] cursor-not-allowed"
                                    )}
                                >
                                    <Send className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    ) : (
                        <p className="text-center text-base text-slate-400 dark:text-[#637381] py-1">
                            Buổi phỏng vấn đã kết thúc.
                        </p>
                    )}
                </div>
            </div>
        </section>
    );
}
