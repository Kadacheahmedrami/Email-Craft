import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function extractCode(input: string): string | null {
    try {
        // If it's a full URL like https://domain/s/abc123, extract code after /s/
        const url = new URL(input);
        const parts = url.pathname.split("/").filter(Boolean);
        // expect ["s", "code"]
        const sIdx = parts.indexOf("s");
        if (sIdx !== -1 && parts.length > sIdx + 1) {
            return parts[sIdx + 1];
        }
        // otherwise, if only code is provided as path, take last segment
        return parts.pop() ?? null;
    } catch {
        // Not a full URL, treat input directly as short code
        if (input && /^[a-z0-9]{4,16}$/i.test(input)) return input;
        return null;
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const input: string | undefined = body?.shortUrl ?? body?.code;
        if (!input) {
            return NextResponse.json({ error: "shortUrl or code is required" }, { status: 400 });
        }

        const code = extractCode(input);
        if (!code) {
            return NextResponse.json({ error: "Invalid short URL or code" }, { status: 400 });
        }

        const record = await prisma.url.findUnique({
            where: { shortCode: code },
        });

        if (!record) {
            return NextResponse.json({ error: "Short URL not found" }, { status: 404 });
        }

        return NextResponse.json({
            shortCode: record.shortCode,
            originalUrl: record.originalUrl,
            clicks: record.clicks,
            createdAt: record.createdAt,
            updatedAt: record.updatedAt,
            userId: record.userId,
        });
    } catch (error) {
        console.error("Shortener info API error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
