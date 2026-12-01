import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendMail } from "@/lib/mailer";

// Quote requests from /contactus are emailed here (override with CONTACT_TO).
const CONTACT_TO = process.env.CONTACT_TO || "write2psquare@gmail.com";

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = clean(body.name, 200);
    const companyname = clean(body.companyname, 200);
    const mobileno = clean(body.mobileno, 20);
    const message = clean(body.message, 5000);

    if (!name || !companyname || !message || !/^[0-9]{10}$/.test(mobileno)) {
      return NextResponse.json(
        { message: "Please fill in all fields with a 10 digit mobile number" },
        { status: 400 }
      );
    }

    // Save first so an enquiry is never lost if the email fails.
    const client = await db();
    await client.execute({
      sql: "INSERT INTO contacts (name, companyname, mobileno, message) VALUES (?, ?, ?, ?)",
      args: [name, companyname, mobileno, message],
    });

    try {
      await sendMail(
        CONTACT_TO,
        `New quote request from ${name} (${companyname})`,
        `A new quote request was submitted on the website.\n\nName: ${name}\nCompany: ${companyname}\nMobile: ${mobileno}\n\nRequirement:\n${message}\n`
      );
    } catch (mailError) {
      console.error("CONTACT EMAIL FAILED:", mailError);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("CONTACT ERROR:", error);
    return NextResponse.json(
      { message: "Could not send your enquiry" },
      { status: 500 }
    );
  }
}
