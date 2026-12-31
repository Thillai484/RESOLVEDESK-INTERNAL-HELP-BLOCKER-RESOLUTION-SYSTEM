package com.resolvedesk.backend.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("d MMM yyyy, h:mm a");

    private final JavaMailSender mailSender;
    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${spring.mail.host:}")
    private String smtpHost;

    @Value("${app.mail-from:${spring.mail.username:}}")
    private String fromAddress;

    @Value("${app.base-url:http://localhost:5173}")
    private String appBaseUrl;

    @Value("${app.resend-api-key:}")
    private String resendApiKey;

    @Value("${app.brevo-api-key:}")
    private String brevoApiKey;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public boolean isConfigured() {
        boolean hasHttpProvider = (resendApiKey != null && !resendApiKey.isBlank())
                || (brevoApiKey != null && !brevoApiKey.isBlank());
        boolean hasSmtp = smtpHost != null && !smtpHost.isBlank()
                && fromAddress != null && !fromAddress.isBlank();
        return hasHttpProvider || hasSmtp;
    }

    /**
     * Sends an invitation email. Returns true on success.
     * Prefers HTTPS email APIs (Resend / Brevo) when configured (works on Railway
     * and hosts that block outbound SMTP ports 25/465/587), falling back to SMTP.
     */
    public boolean sendInvitation(String toEmail, String fullName, String token,
                                  String companyName, String roleName,
                                  LocalDateTime expiresAt) {
        if (!isConfigured()) {
            throw new IllegalStateException(
                    "Email service is not configured (set RESEND_API_KEY, BREVO_API_KEY, or SMTP_* vars)");
        }

        String link = appBaseUrl.replaceAll("/+$", "") + "/invite?token=" + token;
        String roleLabel = roleName.replace('_', ' ');
        String expiry = expiresAt.format(FMT);
        String subject = "You're invited to join " + companyName + " on ResolveDesk";

        String text =
                "Hi " + fullName + ",\n\n" +
                "You have been invited to join " + companyName + " on ResolveDesk as " +
                roleLabel + ".\n\n" +
                "Accept your invitation here:\n" + link + "\n\n" +
                "Invitation code: " + token + "\n" +
                "This invitation expires on " + expiry + " and can only be used with this " +
                "email address (" + toEmail + ").\n\n" +
                "If you were not expecting this invitation, you can ignore this email.\n\n" +
                "— ResolveDesk";

        String html = """
                <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;background:#ffffff">
                  <div style="background:#0B1B33;padding:24px 32px;border-radius:12px 12px 0 0">
                    <span style="color:#C9A227;font-size:22px;font-weight:800">ResolveDesk</span>
                  </div>
                  <div style="padding:32px;border:1px solid #E5E7EB;border-top:none;border-radius:0 0 12px 12px">
                    <h2 style="color:#0B1B33;margin:0 0 8px">You're invited, %s</h2>
                    <p style="color:#4B5563;font-size:14px;line-height:1.6;margin:0 0 20px">
                      <strong>%s</strong> has invited you to join
                      <strong>%s</strong> on ResolveDesk as
                      <strong>%s</strong>.
                    </p>
                    <div style="background:#F8F6EF;border:1px solid #E8D9B0;border-radius:8px;padding:16px;margin-bottom:20px;text-align:center">
                      <div style="font-size:11px;color:#8A7A4F;text-transform:uppercase;letter-spacing:1px">Invitation Code</div>
                      <div style="font-family:monospace;font-size:18px;font-weight:700;color:#0B1B33;letter-spacing:2px;margin-top:4px">%s</div>
                    </div>
                    <div style="text-align:center;margin-bottom:20px">
                      <a href="%s" style="display:inline-block;background:#C9A227;color:#0B1B33;text-decoration:none;font-weight:700;font-size:14px;padding:12px 28px;border-radius:8px">Accept Invitation</a>
                    </div>
                    <p style="color:#6B7280;font-size:12px;line-height:1.6">
                      This invitation expires on <strong>%s</strong> and can only be used with this
                      email address. If the button doesn't work, copy this link:<br/>
                      <a href="%s" style="color:#0B1B33;word-break:break-all">%s</a>
                    </p>
                    <p style="color:#9CA3AF;font-size:11px;margin-top:24px">
                      If you weren't expecting this invitation, you can safely ignore this email.
                    </p>
                  </div>
                </div>
                """.formatted(
                escapeHtml(fullName), escapeHtml(companyName), escapeHtml(companyName),
                escapeHtml(roleLabel), escapeHtml(token), link, expiry, link, link);

        if (resendApiKey != null && !resendApiKey.isBlank()) {
            return sendViaResend(toEmail, subject, text, html);
        }
        if (brevoApiKey != null && !brevoApiKey.isBlank()) {
            return sendViaBrevo(toEmail, fullName, subject, text, html);
        }
        return sendViaSmtp(toEmail, subject, text, html);
    }

    private boolean sendViaResend(String toEmail, String subject, String text, String html) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(resendApiKey.trim());
            Map<String, Object> body = Map.of(
                    "from", fromAddress,
                    "to", List.of(toEmail),
                    "subject", subject,
                    "text", text,
                    "html", html
            );
            restTemplate.exchange("https://api.resend.com/emails", HttpMethod.POST,
                    new HttpEntity<>(body, headers), String.class);
            log.info("Invitation email sent via Resend to {}", toEmail);
            return true;
        } catch (Exception e) {
            log.error("Failed to send invitation email via Resend to {}: {}", toEmail, e.getMessage());
            throw new RuntimeException("Resend delivery failed: " + e.getMessage(), e);
        }
    }

    private boolean sendViaBrevo(String toEmail, String toName, String subject, String text, String html) {
        try {
            String senderEmail = fromAddress;
            String senderName = "ResolveDesk";
            if (fromAddress.contains("<") && fromAddress.contains(">")) {
                senderName = fromAddress.substring(0, fromAddress.indexOf('<')).trim();
                senderEmail = fromAddress.substring(fromAddress.indexOf('<') + 1, fromAddress.indexOf('>')).trim();
            }
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("api-key", brevoApiKey.trim());
            Map<String, Object> body = Map.of(
                    "sender", Map.of("name", senderName.isBlank() ? "ResolveDesk" : senderName, "email", senderEmail),
                    "to", List.of(Map.of("email", toEmail, "name", toName == null ? toEmail : toName)),
                    "subject", subject,
                    "textContent", text,
                    "htmlContent", html
            );
            restTemplate.exchange("https://api.brevo.com/v3/smtp/email", HttpMethod.POST,
                    new HttpEntity<>(body, headers), String.class);
            log.info("Invitation email sent via Brevo to {}", toEmail);
            return true;
        } catch (Exception e) {
            log.error("Failed to send invitation email via Brevo to {}: {}", toEmail, e.getMessage());
            throw new RuntimeException("Brevo delivery failed: " + e.getMessage(), e);
        }
    }

    private boolean sendViaSmtp(String toEmail, String subject, String text, String html) {
        try {
            MimeMessage mime = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, true, "UTF-8");
            helper.setFrom(fromAddress);
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(text, html);
            mailSender.send(mime);
            log.info("Invitation email sent via SMTP to {}", toEmail);
            return true;
        } catch (Exception e) {
            log.error("Failed to send invitation email via SMTP to {}: {}", toEmail, e.getMessage());
            throw new RuntimeException("Email delivery failed: " + e.getMessage(), e);
        }
    }

    private static String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
