import nodemailer from "nodemailer";

interface MailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
}

function buildTransporter(port: number, secure: boolean): nodemailer.Transporter {
  const host = process.env.SMTP_HOST ?? "smtp.gmail.com";
  const pass = (process.env.SMTP_PASS ?? "").replace(/\s+/g, "");

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
    // Force IPv4 to avoid broken IPv6 routes on Windows/ISPs
    family: 4,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 8000,
  } as never);
}

let activePort: number | null = null;
let cachedTransporter: nodemailer.Transporter | null = null;

function getTransporter(port = Number(process.env.SMTP_PORT ?? 587)): nodemailer.Transporter | null {
  if (!smtpConfigured()) return null;
  if (!cachedTransporter || activePort !== port) {
    activePort = port;
    cachedTransporter = buildTransporter(port, port === 465);
  }
  return cachedTransporter;
}

/**
 * Send mail via SMTP with automatic dual-port fallback (port 587 STARTTLS / port 465 SSL)
 * and IPv4 family forced to circumvent ISP/campus firewall drops.
 */
export async function sendMail(options: MailOptions): Promise<boolean> {
  if (!smtpConfigured()) {
    console.log(
      `[mail] SMTP not configured — skipping mail to ${options.to} (subject: ${options.subject})`,
    );
    return false;
  }

  const preferredPort = Number(process.env.SMTP_PORT ?? 587);
  const fallbackPort = preferredPort === 587 ? 465 : 587;
  const portsToTry = [preferredPort, fallbackPort];

  const payload = {
    from: process.env.SMTP_FROM ?? process.env.SMTP_USER,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text ?? options.html.replace(/<[^>]+>/g, " "),
  };

  for (const port of portsToTry) {
    try {
      const transporter = getTransporter(port);
      if (!transporter) continue;
      const info = await transporter.sendMail(payload);
      console.log(
        `[mail] sent to ${options.to} via port ${port} (subject: ${options.subject}) — id: ${info.messageId}`,
      );
      return true;
    } catch (err) {
      console.warn(
        `[mail] attempt on port ${port} failed for ${options.to}: ${String(err).slice(0, 160)}`,
      );
      cachedTransporter = null;
    }
  }

  console.error(`[mail] all SMTP delivery attempts failed for ${options.to}`);
  return false;
}
