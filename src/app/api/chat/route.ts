import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const body = await request.json();
  const chat = await prisma.chat.create({
    data: {
      title: body?.title ?? null,
    },
  });

  return NextResponse.json({ chat });
}
