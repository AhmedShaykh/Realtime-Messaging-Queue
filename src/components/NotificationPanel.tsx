"use client";
import { avatar, floating, iconBtn, linkBtn, scrollCls } from "@/lib/styles";
import { BellOff, Check, CheckCheck, Trash2, User, X } from "lucide-react";
import { Notif } from "@/lib/types";
import { time } from "@/lib/time";

type Props = {
    open: boolean;
    all: Notif[];
    unread: number;
    toasts: Notif[];
    onClose: () => void;
    onOpen: () => void;
    onClearToasts: () => void;
    onDismissToast: (id: string) => void;
    onMarkRead: (id?: string) => void;
    onRemove: (id?: string) => void;
};

const NotificationPanel = ({
    open,
    all,
    unread,
    toasts,
    onClose,
    onOpen,
    onClearToasts,
    onDismissToast,
    onMarkRead,
    onRemove
}: Props) => {
    return (
        <>
            {open && (
                <>
                    <div
                        className="fixed inset-0 z-30"
                        onClick={onClose}
                    />

                    <div className={`${floating} ${scrollCls} top-[60px] max-h-[70vh] overflow-y-auto rounded-xl border border-neutral-800 bg-neutral-950 shadow-2xl shadow-black sm:w-96`}>
                        <div className="sticky top-0 flex items-center justify-between gap-2 border-b border-neutral-800 bg-neutral-950 px-4 py-2.5">
                            <strong className="text-sm">
                                Notifications
                            </strong>

                            <div className="flex items-center">
                                <button
                                    className={linkBtn}
                                    onClick={() => onMarkRead()}
                                    disabled={!unread}
                                    title="Mark All Read"
                                >
                                    <CheckCheck size={14} />

                                    <span className="hidden sm:inline">Mark All Read</span>
                                </button>

                                <button
                                    className={linkBtn}
                                    onClick={() => onRemove()}
                                    disabled={!all.length}
                                    title="Clear all"
                                >
                                    <Trash2 size={14} />

                                    <span className="hidden sm:inline">Clear all</span>
                                </button>

                                <button
                                    className={`${iconBtn} sm:hidden`}
                                    onClick={onClose}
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

                                    No Notifications Yet. Save an Entry To Get One.
                                </li>
                            )}
                            {all.map((n) => (
                                <li
                                    className={`flex items-start gap-3 border-b border-neutral-800 px-4 py-3 last:border-0 ${n.read ? "opacity-50" : ""}`}
                                    key={n.id}
                                >
                                    <span className={`${avatar} relative`}>
                                        <User size={15} />

                                        {!n.read && (
                                            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-neutral-950 bg-white" />
                                        )}
                                    </span>

                                    <div className="min-w-0 flex-1">
                                        <div className="truncate text-sm font-medium">
                                            {n.title}
                                        </div>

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
                                                onClick={() => onMarkRead(n.id)}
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
                                            onClick={() => onRemove(n.id)}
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
                            className="flex cursor-pointer items-start gap-3 rounded-xl border border-neutral-700 bg-neutral-950 p-3 shadow-2xl shadow-black"
                            key={t.id}
                            onClick={() => {
                                onOpen();
                                onClearToasts();
                            }}
                        >
                            <span className={avatar}>
                                <User size={15} />
                            </span>

                            <div className="min-w-0 flex-1">
                                <div className="truncate text-sm font-medium">
                                    {t.title}
                                </div>

                                <div className="mt-0.5 break-words text-sm text-neutral-400">
                                    {t.message}
                                </div>
                            </div>

                            <button
                                className={iconBtn}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDismissToast(t.id);
                                }}
                                aria-label="Dismiss"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </>
    )
};

export default NotificationPanel;