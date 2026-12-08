import { NextRequest, NextResponse } from "next/server";
import { qstash, receiver } from "@/lib/qstash";
import { redis, ratelimit } from "@/lib/redis";

type Entry = { id: string; name: string; message: string; createdAt: number };

type Notif = { id: string; title: string; message: string; createdAt: number };

const route = (req: NextRequest) => req.nextUrl.pathname.replace(/^\/api\//, "").replace(/\/$/, "");

export async function GET(req: NextRequest) {

    const path = route(req);

    if (path === "entries") {

        const entries = await redis.lrange<Entry>("entries", 0, 19);

        return NextResponse.json({ entries });

    }

    if (path === "notifications") {

        const all = await redis.lrange<Notif>("notifications", 0, 49);

        const gone = all.length ? await redis.smismember("notif:hidden", all.map((n) => n.id)) : [];

        const list = all.filter((_, i) => gone[i] !== 1);

        const flags = list.length ? await redis.smismember("notif:read", list.map((n) => n.id)) : [];

        return NextResponse.json({ notifications: list.map((n, i) => ({ ...n, read: flags[i] === 1 })) });

    }

    return NextResponse.json({ error: "Not Found" }, { status: 404 });

};

export async function POST(req: NextRequest) {

    const path = route(req);

    if (path === "entries") {

        const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

        const { success, reset } = await ratelimit.limit(ip);

        if (!success) {

            const wait = Math.max(1, Math.ceil((reset - Date.now()) / 1000));

            return NextResponse.json(
                { error: `Too Many Requests. Try Again In ${wait}s.` },
                { status: 429 }
            );

        }

        const body = await req.json().catch(() => ({}));

        const name = String(body.name ?? "").trim().slice(0, 60);

        const message = String(body.message ?? "").trim().slice(0, 200);

        if (!name || !message) {

            return NextResponse.json({ error: "Enter A Name & A Message." }, { status: 400 });

        }

        const entry: Entry = { id: crypto.randomUUID(), name, message, createdAt: Date.now() };

        await redis.lpush("entries", entry);

        await redis.ltrim("entries", 0, 99);

        let queued = true;

        try {

            await qstash.publishJSON({
                url: `${process.env.APP_URL}/api/notify`,
                body: entry
            });

        } catch (err) {

            queued = false;

            console.error("QStash Publish Failed:", err);

            await redis.lpush("notifications", {
                id: entry.id,
                title: entry.name,
                message: entry.message,
                createdAt: Date.now()
            });

            await redis.ltrim("notifications", 0, 99);

        }

        return NextResponse.json({ entry, queued });

    }

    if (path === "notify") {

        const raw = await req.text();

        try {

            const ok = await receiver.verify({
                signature: req.headers.get("upstash-signature") ?? "",
                body: raw
            });

            if (!ok) throw new Error("bad signature");

        } catch {

            return NextResponse.json({ error: "Invalid Signature" }, { status: 401 });

        }

        const entry: Entry = JSON.parse(raw);

        const notif: Notif = {
            id: entry.id,
            title: entry.name,
            message: entry.message,
            createdAt: Date.now()
        };

        await redis.lpush("notifications", notif);

        await redis.ltrim("notifications", 0, 99);

        return NextResponse.json({ ok: true });

    }

    if (path === "notifications/read") {

        const body = await req.json().catch(() => ({}));

        if (body.all) {

            const list = await redis.lrange<Notif>("notifications", 0, 99);

            if (list.length) {

                const [first, ...rest] = list.map((n) => n.id);

                await redis.sadd("notif:read", first, ...rest);

            }

        } else if (body.id) {

            await redis.sadd("notif:read", String(body.id));

        }

        return NextResponse.json({ ok: true });

    }

    if (path === "notifications/delete") {

        const body = await req.json().catch(() => ({}));

        if (body.all) {

            const list = await redis.lrange<Notif>("notifications", 0, 99);

            if (list.length) {

                const [first, ...rest] = list.map((n) => n.id);

                await redis.sadd("notif:hidden", first, ...rest);

            }

        } else if (body.id) {

            await redis.sadd("notif:hidden", String(body.id));

        }

        return NextResponse.json({ ok: true });

    }

    return NextResponse.json({ error: "Not Found" }, { status: 404 });

};