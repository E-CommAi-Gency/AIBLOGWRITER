import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(request: NextRequest) {
  try {
    const { email, workflow, summary } = await request.json();

    if (!email || !workflow) {
      return NextResponse.json(
        { error: "E-mailadres en workflow zijn vereist" },
        { status: 400 }
      );
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const workflowJson = JSON.stringify(workflow, null, 2);
    const workflowName =
      (workflow as { name?: string }).name || "n8n-workflow";
    const fileName = `${workflowName.replace(/\s+/g, "-").toLowerCase()}.json`;

    await transporter.sendMail({
      from: `"DutchAIGuy Automation" <${process.env.SMTP_FROM}>`,
      to: email,
      subject: `Jouw n8n Workflow: ${workflowName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #2563eb;">Jouw n8n Workflow is klaar!</h1>
          <p>Bedankt voor het gebruik van onze Intelligente n8n Intake Tool.</p>

          <h2 style="color: #1e40af;">Samenvatting</h2>
          <div style="background: #f1f5f9; padding: 16px; border-radius: 8px; margin-bottom: 20px;">
            ${summary ? summary.replace(/\n/g, "<br>") : "Geen samenvatting beschikbaar."}
          </div>

          <h2 style="color: #1e40af;">Instructies</h2>
          <ol style="line-height: 1.8;">
            <li>Download het bijgevoegde JSON-bestand</li>
            <li>Open n8n en ga naar <strong>Workflows</strong></li>
            <li>Klik op <strong>Import from File</strong></li>
            <li>Selecteer het gedownloade JSON-bestand</li>
            <li>Configureer de credentials voor de gebruikte apps</li>
            <li>Test de workflow en activeer deze</li>
          </ol>

          <p style="color: #64748b; font-size: 12px; margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 15px;">
            Dit is een automatisch gegenereerde workflow. Controleer alle stappen en configureer de juiste credentials voordat je de workflow activeert.<br>
            &copy; DutchAIGuy Consultancy
          </p>
        </div>
      `,
      attachments: [
        {
          filename: fileName,
          content: workflowJson,
          contentType: "application/json",
        },
      ],
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Email API error:", error);
    const message =
      error instanceof Error ? error.message : "Er ging iets mis met het versturen van de e-mail";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
