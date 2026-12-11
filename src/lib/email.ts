import { Resend } from 'resend';

export interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export async function sendTransactionalEmail(payload: EmailPayload): Promise<{ sent: boolean; mock: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'Kryzora Solutions <noreply@kryzora.example>';

  if (!apiKey) {
    console.info('[EMAIL MOCK MODE]', {
      from,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
    });
    return { sent: true, mock: true };
  }

  try {
    const resend = new Resend(apiKey);
    await resend.emails.send({
      from,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html ?? `<p>${payload.text.replace(/\n/g, '<br/>')}</p>`,
    });
    return { sent: true, mock: false };
  } catch (error) {
    console.error('[EMAIL ERROR]', error);
    return { sent: false, mock: false };
  }
}
