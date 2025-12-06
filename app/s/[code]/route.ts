import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export async function GET(
    request: Request,
    { params }: { params: { code: string } }
) {
    const code = params.code;
    if (!code) {
        return NextResponse.json({ error: "Short code is required" }, { status: 400 });
    }
    const urlEntry = await prisma.url.findUnique({
        where: { shortCode: code }
    });
    if (!urlEntry) {
        return NextResponse.json({ error: "URL not found" }, { status: 404 });
    }
    urlEntry.clicks += 1;
    await prisma.url.update({
        where: { shortCode: code },
        data: { clicks: urlEntry.clicks }
    });
    return NextResponse.redirect(urlEntry.originalUrl);
}