import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function GET() {
    return NextResponse.json({ message: "Shortener API is working!" });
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
                userId: "7f308e6d-152a-4ded-a526-b29b7c258f5f" //session.user.id
            }
        });
        return NextResponse.json(newUrl, { status: 201 });
    } catch (error) {
        console.error("Shortener API error:", error);
        return NextResponse.json({
            error: "Internal Server Error",
            details: error instanceof Error ? error.message : "Unknown error"
        }, { status: 500 });
    }
}