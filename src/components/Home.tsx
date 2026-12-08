"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
    Bell,
    BellOff,
    Check,
    CheckCheck,
    CircleAlert,
    CircleCheck,
    Database,
    FlaskConical,
    Inbox,
    Loader2,
    MessageSquarePlus,
    Send,
    Trash2,
    User,
    X,
    Zap,
} from "lucide-react";

type Notif = {
    id: string;
    title: string;
    message: string;
    createdAt: number;
    read: boolean;
};

type Entry = {
    id: string;
    name: string;
    message: string;
    createdAt: number;
};

const inputCls =
    "w-full rounded-md border border-neutral-800 bg-black px-3 py-2 text-base text-white outline-none transition placeholder:text-neutral-500 focus:border-neutral-500 focus:ring-2 focus:ring-white/10 sm:text-sm";

const primaryBtn =
    "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-white px-4 text-sm font-medium text-black transition hover:bg-neutral-200 disabled:cursor-wait disabled:opacity-60";

const ghostBtn =
    "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-neutral-800 bg-black px-4 text-sm font-medium text-neutral-200 transition hover:bg-neutral-900 hover:text-white";

const iconBtn =
    "grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-md text-neutral-500 transition hover:bg-neutral-800 hover:text-white";

const linkBtn =
    "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs text-neutral-400 transition hover:bg-neutral-900 hover:text-white disabled:cursor-default disabled:text-neutral-700 disabled:hover:bg-transparent";

const card = "rounded-xl border border-neutral-800 bg-neutral-950 p-4 sm:p-5";

const floating =
    "fixed inset-x-3 z-40 sm:inset-x-auto sm:right-[max(0.75rem,calc(50vw_-_20rem))]";

const avatar =
    "grid h-8 w-8 shrink-0 place-items-center rounded-full border border-neutral-800 bg-black text-neutral-300";

const time = (t: number) =>
    new Date(t).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    });

const Home = () => {
    const [name, setName] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<{ text: string; ok: boolean } | null>(
        null
    );
    const [entries, setEntries] = useState<Entry[]>([]);
    const [notifs, setNotifs] = useState<Notif[]>([]);
    const [local, setLocal] = useState<Notif[]>([]);
    const [open, setOpen] = useState(false);
    const [toasts, setToasts] = useState<Notif[]>([]);

    const seen = useRef<Set<string> | null>(null);
    const audio = useRef<AudioContext | null>(null);
    const removed = useRef<Set<string>>(new Set());

    const dismissToast = useCallback(
        (id: string) => setToasts((t) => t.filter((x) => x.id !== id)),
        []
    );

    const pushToast = useCallback((n: Notif) => {
        setToasts((t) => [n, ...t.filter((x) => x.id !== n.id)].slice(0, 5));
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== n.id)), 5000);
    }, []);

    useEffect(() => {
        const unlock = () => {
            audio.current ??= new AudioContext();
            audio.current.resume();
        };
        window.addEventListener("pointerdown", unlock, { once: true });
        return () => window.removeEventListener("pointerdown", unlock);
    }, []);

    const chime = useCallback(() => {
        const c = (audio.current ??= new AudioContext());
        c.resume();
        [880, 1318].forEach((freq, i) => {
            const o = c.createOscillator();
            const g = c.createGain();
            const t0 = c.currentTime + i * 0.14;
            o.type = "sine";
            o.frequency.value = freq;
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
            o.connect(g).connect(c.destination);
            o.start(t0);
            o.stop(t0 + 0.45);
        });
    }, []);

    const load = useCallback(async () => {
        try {
            const [n, e] = await Promise.all([
                fetch("/api/notifications").then((r) => r.json()),
                fetch("/api/entries").then((r) => r.json()),
            ]);

            const list: Notif[] = (n.notifications ?? []).filter(
                (x: Notif) => !removed.current.has(x.id)
            );

            setNotifs(list);
            setEntries(e.entries ?? []);

            if (seen.current === null) {
                seen.current = new Set(list.map((x) => x.id));
                return;
            }

            const fresh = list.filter((x) => !seen.current!.has(x.id));

            if (fresh.length) {
                fresh.forEach((x) => {
                    seen.current!.add(x.id);
                    pushToast(x);
                });
                chime();
            }
        } catch { }
    }, [chime, pushToast]);

    useEffect(() => {
        load();
        const id = setInterval(load, 2000);
        return () => clearInterval(id);
    }, [load]);

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);
        setStatus(null);

        try {
            const res = await fetch("/api/entries", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, message }),
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                setStatus({
                    text: data.error ?? `Server error (${res.status}). Check the terminal.`,
                    ok: false,
                });
            } else {
                setStatus({
                    text:
                        data.queued === false
                            ? "Saved. QStash is not reachable, check the terminal."
                            : "Saved.",
                    ok: true,
                });

                const en: Entry = data.entry;
                const n: Notif = {
                    id: en.id,
                    title: en.name,
                    message: en.message,
                    createdAt: en.createdAt,
                    read: false,
                };

                seen.current?.add(en.id);
                setLocal((l) => [n, ...l]);
                chime();
                pushToast(n);
                setName("");
                setMessage("");
            }
        } catch {
            setStatus({ text: "Network Error. Try again.", ok: false });
        }

        setLoading(false);
    }

    function testNotify() {
        audio.current ??= new AudioContext();
        audio.current.resume();

        const n: Notif = {
            id: `test-${Date.now()}`,
            title: "Testing User",
            message: "Testing Notification...",
            createdAt: Date.now(),
            read: false,
        };

        setLocal((l) => [n, ...l]);
        chime();
        pushToast(n);
    }

    async function remove(id?: string) {
        const keep = (l: Notif[]) => (id ? l.filter((n) => n.id !== id) : []);

        if (id) removed.current.add(id);
        else[...local, ...notifs].forEach((n) => removed.current.add(n.id));

        setNotifs(keep);
        setLocal(keep);

        if (id?.startsWith("test-")) return;

        try {
            await fetch("/api/notifications/delete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(id ? { id } : { all: true }),
            });
        } catch { }
    }

    async function markRead(id?: string) {
        const mark = (l: Notif[]) =>
            l.map((n) => (!id || n.id === id ? { ...n, read: true } : n));

        setNotifs(mark);
        setLocal(mark);

        if (id?.startsWith("test-")) return;

        try {
            await fetch("/api/notifications/read", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(id ? { id } : { all: true }),
            });
        } catch { }
    }

    const byId = new Map<string, Notif>();
    [...local, ...notifs].forEach((n) => byId.set(n.id, n));
    const all = [...byId.values()].sort((a, b) => b.createdAt - a.createdAt);
    const unread = all.filter((n) => !n.read).length;

    return (
        <main className="min-h-screen bg-black text-white antialiased">
            <header className="sticky top-0 z-30 border-b border-neutral-800 bg-black">
                <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-3 px-4">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-white text-black">
                            <Zap size={15} strokeWidth={2.5} />
                        </span>
                        <h1 className="truncate text-sm font-semibold tracking-tight sm:text-base">
                            Real-Time Messaging Queue
                        </h1>
                    </div>

                    <button
                        className="relative grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-md border border-neutral-800 bg-black text-neutral-300 transition hover:bg-neutral-900 hover:text-white"
                        onClick={() => setOpen((o) => !o)}
                        aria-label="Notifications"
                        aria-expanded={open}
                    >
                        <Bell size={18} />
                        {unread > 0 && (
                            <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-black">
                                {unread > 99 ? "99+" : unread}
                            </span>
                        )}
                    </button>
                </div>
            </header>

            {open && (
                <>
                    <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
                    <div
                        className={`${floating} top-[60px] max-h-[70vh] overflow-auto rounded-xl border border-neutral-800 bg-neutral-950 shadow-2xl shadow-black sm:w-96`}
                    >
                        <div className="sticky top-0 flex items-center justify-between gap-2 border-b border-neutral-800 bg-neutral-950 px-4 py-2.5">
                            <strong className="text-sm">Notifications</strong>
                            <div className="flex items-center">
                                <button
                                    className={linkBtn}
                                    onClick={() => markRead()}
                                    disabled={!unread}
                                    title="Mark all read"
                                >
                                    <CheckCheck size={14} />
                                    <span className="hidden sm:inline">Mark all read</span>
                                </button>
                                <button
                                    className={linkBtn}
                                    onClick={() => remove()}
                                    disabled={!all.length}
                                    title="Clear all"
                                >
                                    <Trash2 size={14} />
                                    <span className="hidden sm:inline">Clear all</span>
                                </button>
                                <button
                                    className={`${iconBtn} sm:hidden`}
                                    onClick={() => setOpen(false)}
                                    aria-label="Close"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>

                        <ul>
                            {all.length === 0 && (
                                <li className="grid place-items-center gap-2 px-4 py-10 text-center text-sm text-neutral-500">
                                    <BellOff size={22} />
                                    No notifications yet. Save an entry to get one.
                                </li>
                            )}
                            {all.map((n) => (
                                <li
                                    key={n.id}
                                    className={`flex items-start gap-3 border-b border-neutral-800 px-4 py-3 last:border-0 ${n.read ? "opacity-50" : ""
                                        }`}
                                >
                                    <span className={`${avatar} relative`}>
                                        <User size={15} />
                                        {!n.read && (
                                            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-neutral-950 bg-white" />
                                        )}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="truncate text-sm font-medium">{n.title}</div>
                                        <div className="mt-0.5 break-words text-sm text-neutral-400">
                                            {n.message}
                                        </div>
                                        <div className="mt-1 text-[11px] text-neutral-600">
                                            {time(n.createdAt)}
                                        </div>
                                    </div>
                                    <div className="flex shrink-0 items-center">
                                        {!n.read ? (
                                            <button
                                                className={iconBtn}
                                                onClick={() => markRead(n.id)}
                                                aria-label="Mark as read"
                                                title="Mark as read"
                                            >
                                                <Check size={16} />
                                            </button>
                                        ) : (
                                            <span className="grid h-8 w-8 place-items-center text-neutral-500">
                                                <CheckCheck size={16} />
                                            </span>
                                        )}
                                        <button
                                            className={iconBtn}
                                            onClick={() => remove(n.id)}
                                            aria-label="Remove notification"
                                            title="Remove"
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </>
            )}

            {!open && toasts.length > 0 && (
                <div className={`${floating} top-[68px] grid gap-2 sm:w-80`}>
                    {toasts.map((t) => (
                        <div
                            key={t.id}
                            className="flex cursor-pointer items-start gap-3 rounded-xl border border-neutral-700 bg-neutral-950 p-3 shadow-2xl shadow-black"
                            onClick={() => {
                                setOpen(true);
                                setToasts([]);
                            }}
                        >
                            <span className={avatar}>
                                <User size={15} />
                            </span>
                            <div className="min-w-0 flex-1">
                                <div className="truncate text-sm font-medium">{t.title}</div>
                                <div className="mt-0.5 break-words text-sm text-neutral-400">
                                    {t.message}
                                </div>
                            </div>
                            <button
                                className={iconBtn}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    dismissToast(t.id);
                                }}
                                aria-label="Dismiss"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <div className="mx-auto max-w-2xl space-y-4 px-4 py-6 pb-16">
                <section className={card}>
                    <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                        <MessageSquarePlus size={16} className="text-neutral-400" />
                        Add an Entry
                    </h2>
                    <form onSubmit={submit} className="grid gap-4">
                        <label className="grid gap-1.5 text-sm text-neutral-400">
                            Name
                            <input
                                className={inputCls}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Dr Doom"
                                maxLength={60}
                                required
                            />
                        </label>
                        <label className="grid gap-1.5 text-sm text-neutral-400">
                            Message
                            <textarea
                                className={`${inputCls} resize-y`}
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Write your message"
                                maxLength={200}
                                rows={3}
                                required
                            />
                        </label>
                        <div className="grid gap-2 sm:grid-cols-2">
                            <button className={primaryBtn} disabled={loading}>
                                {loading ? (
                                    <Loader2 size={16} className="animate-spin" />
                                ) : (
                                    <Send size={16} />
                                )}
                                {loading ? "Saving…" : "Save Data"}
                            </button>
                            <button
                                type="button"
                                className={ghostBtn}
                                onClick={testNotify}
                            >
                                <FlaskConical size={16} />
                                Test notification
                            </button>
                        </div>
                    </form>
                    {status && (
                        <p
                            className={`mt-4 flex items-start gap-2 text-sm ${status.ok ? "text-neutral-200" : "text-red-400"
                                }`}
                        >
                            {status.ok ? (
                                <CircleCheck size={16} className="mt-0.5 shrink-0" />
                            ) : (
                                <CircleAlert size={16} className="mt-0.5 shrink-0" />
                            )}
                            <span className="min-w-0 break-words">{status.text}</span>
                        </p>
                    )}
                </section>

                <section className={card}>
                    <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                        <Database size={16} className="text-neutral-400" />
                        Saved in Redis
                    </h2>
                    <ul>
                        {entries.length === 0 && (
                            <li className="grid place-items-center gap-2 py-8 text-sm text-neutral-500">
                                <Inbox size={22} />
                                Nothing saved yet.
                            </li>
                        )}
                        {entries.map((e) => (
                            <li
                                key={e.id}
                                className="flex items-center gap-3 border-b border-neutral-800 py-3 last:border-0"
                            >
                                <span className={avatar}>
                                    <User size={15} />
                                </span>
                                <span className="grid min-w-0 flex-1 gap-0.5">
                                    <strong className="truncate text-sm font-medium">
                                        {e.name}
                                    </strong>
                                    <span className="break-words text-sm text-neutral-400">
                                        {e.message}
                                    </span>
                                </span>
                                <span className="shrink-0 text-[11px] text-neutral-600">
                                    {time(e.createdAt)}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </main>
    );
};

export default Home;