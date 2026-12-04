import { Resend } from "resend";
import { RESEND_API_KEY, CONTACT_TO_EMAIL } from "astro:env/server";

export const prerender = false;

function escapeHtml(value) {
    return value.replace(/[&<>"']/g, (character) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        };

        return entities[character];
    });
}

export async function POST({ request, redirect }) {
    const formData = await request.formData();

    if (formData.get("website")) {
        return redirect("/thanks", 303);
    }

    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();
    const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (
        !name ||
        !emailLooksValid ||
        !message ||
        name.length > 100 ||
        message.length > 2000
    ) {
        return redirect("/error", 303);
    }

    if (!RESEND_API_KEY || !CONTACT_TO_EMAIL) {
        console.error("Missing RESEND_API_KEY or CONTACT_TO_EMAIL");
        return redirect("/error", 303);
    }

    const resend = new Resend(RESEND_API_KEY);
    const escapedName = escapeHtml(name);
    const escapedEmail = escapeHtml(email);
    const escapedMessage = escapeHtml(message).replace(/\r?\n/g, "<br>");
    const { error } = await resend.emails.send({
        from: "Website Contact <onboarding@resend.dev>",
        to: CONTACT_TO_EMAIL,
        replyTo: email,
        subject: "New website contact message",
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
        html: `
            <div style="margin:0;padding:32px 16px;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
                <div style="max-width:600px;margin:0 auto;">
                    <div style="padding:24px 28px;background-color:#0f766e;border-radius:16px 16px 0 0;">
                        <p style="margin:0 0 8px;color:#ccfbf1;font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;">Website contact</p>
                        <h1 style="margin:0;color:#ffffff;font-size:24px;line-height:1.3;">You have a new message</h1>
                    </div>
                    <div style="padding:28px;background-color:#ffffff;border:1px solid #e2e8f0;border-top:0;border-radius:0 0 16px 16px;">
                        <p style="margin:0 0 6px;color:#64748b;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;">From</p>
                        <p style="margin:0;font-size:16px;font-weight:bold;">${escapedName}</p>
                        <p style="margin:4px 0 24px;font-size:14px;">
                            <a href="mailto:${encodeURIComponent(email)}" style="color:#0f766e;text-decoration:none;">${escapedEmail}</a>
                        </p>
                        <p style="margin:0 0 10px;color:#64748b;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;">Message</p>
                        <div style="padding:18px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;font-size:15px;line-height:1.7;overflow-wrap:anywhere;">${escapedMessage}</div>
                        <p style="margin:24px 0 0;color:#94a3b8;font-size:12px;">Reply directly to this email to respond.</p>
                    </div>
                </div>
            </div>
        `,
    });

    if (error) {
        console.error(error);
        return redirect("/error", 303);
    }

    return redirect("/thanks", 303);
}