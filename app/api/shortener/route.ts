import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function GET(request: Request, params: { shortCode: string }) {
    const shortCode = params.shortCode;
    if (!shortCode) {
        return NextResponse.json({ error: "Short code is required" }, { status: 400 });
    }
    const Url = await prisma.url.findUnique({
        where: { shortCode: shortCode }
    });
    if (!Url) {
        return NextResponse.json({ error: "URL not found" }, { status: 404 });
    }
    const originalUrl = Url.originalUrl;

    return NextResponse.json({ originalUrl }, { status: 200 });
}
export async function POST(request: Request) {
    try {
        // const session = await getServerSession(authOptions);
        // if (!session?.user?.id) {
        //     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        // }
        const { url } = await request.json();
        if (!url) {
            return NextResponse.json({ error: "Valid URL is required" }, { status: 400 });
        }
        let isUnique = false;
        let uniqueCode: string;
        let attempts = 0;
        const maxAttempts = 10;
        do {
            uniqueCode = Math.random().toString(36).substring(2, 8);
            const existing = await prisma.url.findUnique({
                where: { shortCode: uniqueCode }
            });

            if (!existing) {
                break;
            }

            attempts++;
            if (attempts >= maxAttempts) {
                return NextResponse.json({ error: "Unable to generate unique code" }, { status: 500 });
            }
        } while (attempts < maxAttempts);
        const newUrl = await prisma.url.create({
            data: {
                originalUrl: url,
                shortCode: uniqueCode,
                userId: "cc9c3b75-135a-499b-a0aa-e6517db59f54" //session.user.id
            }
        });
        console.log("Created short URL:", newUrl);

        return NextResponse.json(newUrl, { status: 201 });
    } catch (error) {
        console.error("Shortener API error:", error);
        return NextResponse.json({
            error: "Internal Server Error",
            details: error instanceof Error ? error.message : "Unknown error"
        }, { status: 500 });
    }
}