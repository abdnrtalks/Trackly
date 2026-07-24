import os
import html
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

# Chargement automatique du fichier .env
# python-dotenv charge les variables AVANT que os.getenv() soit appelé
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass  # Si python-dotenv n'est pas installé, les variables système sont utilisées

# Configuration du serveur SMTP Gmail
SMTP_HOST = "smtp.gmail.com"
SMTP_PORT = 465


def get_credentials():
    """
    Lit les identifiants à chaque appel depuis les variables d'environnement.
    Cela permet de changer le .env sans redémarrer le serveur.
    """
    email    = os.getenv("ALERT_SENDER_EMAIL", "").strip()
    password = os.getenv("ALERT_SENDER_PASSWORD", "").strip()
    return email, password


def send_alert_email(to_email, product_name, current_price, threshold, product_url):
    """
    Envoie un email HTML à l'utilisateur quand le prix passe sous son seuil.

    Paramètres:
    - to_email      : Adresse de destination (l'utilisateur).
    - product_name  : Nom du produit concerné.
    - current_price : Nouveau prix détecté.
    - threshold     : Seuil d'alerte défini par l'utilisateur.
    - product_url   : Lien vers l'annonce d'origine.
    """

    # ── Étape 1 : Lecture des identifiants ───────────────────────────────────
    SENDER_EMAIL, SENDER_PASSWORD = get_credentials()

    if not SENDER_EMAIL or not SENDER_PASSWORD:
        raise ValueError(
            "Identifiants manquants dans le .env :\n"
            "  ALERT_SENDER_EMAIL=ton_email@gmail.com\n"
            "  ALERT_SENDER_PASSWORD=xxxx xxxx xxxx xxxx  (App Password Google)"
        )

    # ── Étape 2 : Sécurisation XSS ───────────────────────────────────────────
    safe_name = html.escape(str(product_name))
    safe_url  = html.escape(str(product_url))

    # ── Étape 3 : Construction du message MIME ───────────────────────────────
    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"🚨 Prix en baisse — {safe_name}"
    msg["From"]    = SENDER_EMAIL
    msg["To"]      = to_email

    # ── Étape 4 : Corps HTML de l'email ──────────────────────────────────────
    html_body = f"""
    <html>
      <body style="font-family:Arial,sans-serif;line-height:1.6;color:#111;
                   max-width:600px;margin:0 auto;padding:20px">

        <div style="background:#f0fdf4;border:1px solid #86efac;
                    border-radius:12px;padding:24px;margin-bottom:20px">
          <h2 style="color:#15803d;margin:0 0 8px">🚨 Prix en baisse détecté</h2>
          <p style="color:#166534;margin:0;font-size:14px">
            Votre seuil d'alerte a été atteint
          </p>
        </div>

        <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
          <tr>
            <td style="padding:12px;border-bottom:1px solid #e5e7eb;
                       color:#6b7280;font-size:14px">Produit</td>
            <td style="padding:12px;border-bottom:1px solid #e5e7eb;
                       font-weight:700">{safe_name}</td>
          </tr>
          <tr>
            <td style="padding:12px;border-bottom:1px solid #e5e7eb;
                       color:#6b7280;font-size:14px">Prix actuel</td>
            <td style="padding:12px;border-bottom:1px solid #e5e7eb;
                       font-weight:700;color:#15803d;font-size:18px">
              {current_price:,} DA
            </td>
          </tr>
          <tr>
            <td style="padding:12px;color:#6b7280;font-size:14px">
              Votre seuil
            </td>
            <td style="padding:12px;font-weight:600">{threshold:,} DA</td>
          </tr>
        </table>

        <a href="{safe_url}" target="_blank"
           style="display:inline-block;padding:12px 24px;background:#10b981;
                  color:white;text-decoration:none;border-radius:8px;
                  font-weight:700;font-size:15px">
          Voir l'annonce →
        </a>

        <p style="margin-top:24px;font-size:12px;color:#9ca3af">
          Vous recevez cet email car vous avez activé les alertes prix sur Trackly.<br>
          Pour désactiver, rendez-vous sur votre dashboard.
        </p>

      </body>
    </html>
    """

    msg.attach(MIMEText(html_body, "html"))

    # ── Étape 5 : Envoi via SMTP SSL ─────────────────────────────────────────
    try:
        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT) as server:
            server.login(SENDER_EMAIL, SENDER_PASSWORD)
            server.sendmail(SENDER_EMAIL, to_email, msg.as_string())
            print(f"[Email] ✅ Alerte envoyée à {to_email} pour : {product_name}")
    except smtplib.SMTPAuthenticationError:
        raise RuntimeError(
            "Erreur d'authentification Gmail.\n"
            "→ Vérifiez que ALERT_SENDER_PASSWORD est bien un App Password Google (16 caractères),\n"
            "  pas votre mot de passe Gmail normal."
        )
    except smtplib.SMTPException as e:
        print(f"[Email] ❌ Erreur SMTP : {e}")
        raise