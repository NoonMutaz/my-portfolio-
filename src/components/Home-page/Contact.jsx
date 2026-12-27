import { Button, Row, Col } from "react-bootstrap";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { motion, useReducedMotion } from "framer-motion";
import {
  FaUser,
  FaEnvelope,
  FaCommentDots,
  FaPaperPlane,
  FaPhone,
  FaLinkedin,
  FaGithub,
  FaCopy,
  FaCheck,
  FaFileDownload,
} from "react-icons/fa";
import { colors, fonts, gradients } from "../../data/Colors-data";
import cv from "../../assets/Noon_Almutaz_cv.pdf";
import { t } from "../../i18n";

const RECIPIENT_EMAIL = "noonalmutaz002@gmail.com";
const WEB3FORMS_ACCESS_KEY = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;

const ContactWrapper = styled.div`
  position: relative;
  border-radius: 24px;
  padding: 1px;
  background: ${gradients.border};
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.4);
`;

const ContactCard = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
  gap: 0;
  border-radius: 23px;
  overflow: hidden;
  background: ${colors.spaceMid};
  backdrop-filter: blur(16px);
  color: ${colors.white};

  @media (max-width: 768px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const InfoPanel = styled.div`
  padding: clamp(1.8rem, 4vw, 2.5rem);
  background: linear-gradient(
    160deg,
    rgba(14, 116, 200, 0.12) 0%,
    rgba(6, 18, 48, 0.4) 60%,
    transparent 100%
  );
  border-inline-end: 1px solid ${colors.border};
  display: flex;
  flex-direction: column;
  gap: 1.5rem;

  @media (max-width: 768px) {
    border-inline-end: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  }
`;

const PanelTitle = styled.h3`
  margin: 0;
  color: ${colors.white};
  font-family: ${fonts.display};
  font-size: 1.25rem;
  font-weight: 600;
  letter-spacing: -0.02em;
`;

const PanelText = styled.p`
  margin: 0;
  color: ${colors.muted};
  font-size: 0.95rem;
  line-height: 1.7;
`;

const QuickLinks = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  margin-top: auto;
`;

const QuickLink = styled.a`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: 12px;
  border: 1px solid ${colors.border};
  background: ${colors.accentSoft};
  color: ${colors.muted};
  text-decoration: none;
  font-size: 0.9rem;
  transition: all 0.25s ease;

  svg {
    color: ${colors.neon};
    font-size: 1rem;
    flex-shrink: 0;
  }

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &:hover {
    border-color: ${colors.borderHover};
    background: rgba(56, 189, 248, 0.12);
    color: ${colors.white};
    transform: translateX(${t("4px", "-4px")});
  }
`;

const EmailRow = styled.div`
  display: flex;
  gap: 0.5rem;

  > a {
    flex: 1;
    min-width: 0;
  }
`;

const CopyButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 46px;
  border-radius: 12px;
  border: 1px solid ${colors.border};
  background: ${colors.accentSoft};
  color: ${({ $copied }) => ($copied ? colors.white : colors.neon)};
  transition: all 0.25s ease;

  &:hover {
    border-color: ${colors.borderHover};
    background: rgba(56, 189, 248, 0.18);
  }
`;

const ResumeLink = styled(QuickLink)`
  justify-content: center;
  border-color: ${colors.borderHover};
  color: ${colors.white};
  font-weight: 600;
`;

const VisuallyHidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

const SentPanel = styled(motion.div)`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  min-height: 420px;
  padding: clamp(1.8rem, 4vw, 2.5rem);
  text-align: center;
  background: radial-gradient(circle at 50% 38%, rgba(56, 189, 248, 0.16), ${colors.spaceDeep} 62%);
`;

const SentIcon = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  margin-bottom: 0.5rem;
  border-radius: 50%;
  background: linear-gradient(135deg, #0ea5e9, #7dd3fc);
  color: #021018;
  font-size: 1.4rem;
  box-shadow: 0 0 40px rgba(56, 189, 248, 0.45);
`;

const SendAnother = styled.button`
  margin-top: 0.75rem;
  padding: 0.6rem 1.2rem;
  border-radius: 6px;
  border: 1px solid ${colors.border};
  background: transparent;
  color: ${colors.accentLight};
  font-size: 0.88rem;
  font-weight: 600;

  &:hover {
    border-color: ${colors.borderHover};
    background: ${colors.accentSoft};
  }
`;

/* Drawn pointing right, then turned to face its direction of travel */
const MeteorTrail = styled(motion.span)`
  position: fixed;
  z-index: 2500;
  width: 170px;
  height: 3px;
  border-radius: 3px;
  background: linear-gradient(to right, transparent, #38bdf8 70%, #ffffff);
  filter: drop-shadow(0 0 8px #38bdf8);
  pointer-events: none;
`;

const FormPanel = styled.form`
  padding: clamp(1.8rem, 4vw, 2.5rem);
  position: relative;
  color-scheme: dark;
  background: ${colors.spaceDeep};
`;

const FieldGroup = styled.div`
  margin-bottom: 1.25rem;
`;

const FieldLabel = styled.label`
  display: block;
  color: ${colors.muted};
  font-family: ${fonts.mono};
  font-weight: 500;
  font-size: ${t("0.72rem", "0.85rem")};
  margin-bottom: 0.5rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
`;

const inputStyles = `
  width: 100%;
  background: rgba(6, 18, 48, 0.8);
  border: 1px solid ${colors.border};
  color: ${colors.white};
  border-radius: 6px;
  padding-block: 0.85rem;
  padding-inline: 2.75rem 1rem;
  font-size: 0.95rem;
  font-family: inherit;
  line-height: 1.5;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
  caret-color: ${colors.neon};

  &::placeholder {
    color: ${colors.muted};
    opacity: 0.7;
  }

  &:focus {
    background: rgba(8, 24, 56, 0.9);
    border-color: ${colors.borderHover};
    box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.12);
    outline: none;
  }

  &:-webkit-autofill,
  &:-webkit-autofill:hover,
  &:-webkit-autofill:focus {
    -webkit-text-fill-color: ${colors.white};
    -webkit-box-shadow: 0 0 0 1000px rgba(6, 18, 48, 0.95) inset;
    box-shadow: 0 0 0 1000px rgba(6, 18, 48, 0.95) inset;
    border-color: ${colors.borderHover};
    transition: background-color 5000s ease-in-out 0s;
  }
`;

const InputWrap = styled.div`
  position: relative;

  svg {
    position: absolute;
    inset-inline-start: 1rem;
    top: 50%;
    transform: translateY(-50%);
    color: ${colors.accent};
    font-size: 0.9rem;
    pointer-events: none;
    z-index: 1;
  }

  /* Not "textarea": daisyUI styles that class name */
  &.multiline svg {
    top: 1rem;
    transform: none;
  }
`;

const StyledInput = styled.input`
  ${inputStyles}
`;

const StyledTextarea = styled.textarea`
  ${inputStyles}
  min-height: 130px;
  resize: vertical;
  padding-top: 0.9rem;
`;

const SubmitRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  margin-top: 0.5rem;
`;

const NeonButton = styled(Button)`
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  background: linear-gradient(135deg, #0ea5e9, #38bdf8) !important;
  color: #021018 !important;
  border: none !important;
  padding: 0.75rem 1.75rem;
  font-size: 0.92rem;
  border-radius: 6px;
  font-weight: 700;
  box-shadow: 0 4px 20px rgba(56, 189, 248, 0.3);
  transition: all 0.25s ease;

  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 28px rgba(56, 189, 248, 0.4);
    background: linear-gradient(135deg, #0ea5e9, #38bdf8) !important;
    color: #021018 !important;
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    box-shadow: none;
  }
`;

const StatusMessage = styled.div`
  font-size: 0.88rem;
  color: ${(props) =>
    props.$type === "error"
      ? "#f87171"
      : props.$type === "success"
        ? colors.neon
        : "#9ca3af"};
`;

/** One shooting star that carries the message up and out of the screen. */
function Meteor({ from, onDone }) {
  const dx = Math.min(window.innerWidth * 0.4, 520);
  const dy = -(from.y + 200);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

  return createPortal(
    <MeteorTrail
      aria-hidden="true"
      style={{ left: from.x - 85, top: from.y }}
      initial={{ x: 0, y: 0, rotate: angle, scaleX: 0.2, opacity: 0 }}
      animate={{ x: dx, y: dy, rotate: angle, scaleX: 1, opacity: [0, 1, 1, 0.9] }}
      transition={{ duration: 1.1, ease: [0.5, 0, 0.8, 0.5] }}
      onAnimationComplete={onDone}
    />,
    document.body
  );
}

const QUICK_LINKS = [
  // {
  //   href: "tel:+966581019574",
  //   icon: FaPhone,
  //   label: "+966 581 019 574",
  // },
  {
    href: "https://www.linkedin.com/in/noon-almutaz-059a61267",
    icon: FaLinkedin,
    label: "LinkedIn",
    external: true,
  },
  {
    href: "https://github.com/NoonMutaz",
    icon: FaGithub,
    label: "GitHub",
    external: true,
  },
];

async function sendContactEmail({ name, email, message }) {
  if (!WEB3FORMS_ACCESS_KEY) {
    throw new Error("MISSING_ACCESS_KEY");
  }

  const response = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      access_key: WEB3FORMS_ACCESS_KEY,
      name,
      email,
      message,
      subject: `Portfolio message from ${name}`,
      from_name: name,
      replyto: email,
    }),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Failed to send message");
  }

  return data;
}

const EMPTY_FORM = { name: "", email: "", message: "" };
// Survives closing the rocket, so a half-written message is not lost
let draft = EMPTY_FORM;

export default function Contact() {
  const [formData, setFormData] = useState(draft);
  const updateForm = (next) => {
    draft = next;
    setFormData(next);
  };

  const [status, setStatus] = useState({ type: "", message: "" });
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [meteor, setMeteor] = useState(null);
  const submitRef = useRef(null);
  const sentRef = useRef(null);
  const reducedMotion = useReducedMotion();

  // The form is gone at this point, so move focus to its replacement
  useEffect(() => {
    if (isSent) sentRef.current?.focus({ preventScroll: true });
  }, [isSent]);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(RECIPIENT_EMAIL);
      setCopied(true);
    } catch (error) {
      console.error("Could not copy the email address:", error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSending(true);
    setStatus({ type: "loading", message: t("Sending your message...", "جارٍ إرسال رسالتك...") });

    try {
      await sendContactEmail(formData);
      updateForm(EMPTY_FORM);
      setStatus({ type: "", message: "" });
      const button = submitRef.current?.getBoundingClientRect();
      if (button && !reducedMotion) {
        setMeteor({ x: button.left + button.width / 2, y: button.top });
      }
      setIsSent(true);
    } catch (error) {
      console.error("Error sending message:", error);
      const isMissingKey = error.message === "MISSING_ACCESS_KEY";
      setStatus({
        type: "error",
        message: isMissingKey
          ? t(
              `Email is not configured yet. Please contact me at ${RECIPIENT_EMAIL}.`,
              `الإرسال من هنا غير مفعّل بعد. راسلني على ${RECIPIENT_EMAIL}`
            )
          : t(
              `Something went wrong. Please email me at ${RECIPIENT_EMAIL}.`,
              `حدث خطأ. راسلني على ${RECIPIENT_EMAIL}`
            ),
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Row className="justify-content-center">
      <Col lg={10}>
        <ContactWrapper>
          <ContactCard>
            <InfoPanel>
              <div>
                <PanelTitle style={{ marginBottom: "0.6rem" }}>{t("Let's work together", "لنعمل معًا")}</PanelTitle>
                <PanelText>
                  {t(
                    "I'm open to software engineering roles. Send me a message and I'll reply within 24 hours.",
                    "أرحّب بفرص العمل في هندسة البرمجيات. أرسل لي رسالة وسأرد خلال 24 ساعة."
                  )}
                </PanelText>
              </div>

              <QuickLinks>
                <ResumeLink href={cv} download="Noon_Almutaz_CV.pdf">
                  <FaFileDownload />
                  <span>{t("Download resume", "تحميل السيرة الذاتية (بالإنجليزية)")}</span>
                </ResumeLink>
                <EmailRow>
                  <QuickLink href={`mailto:${RECIPIENT_EMAIL}`}>
                    <FaEnvelope />
                    <span dir="ltr">{RECIPIENT_EMAIL}</span>
                  </QuickLink>
                  <CopyButton
                    type="button"
                    onClick={copyEmail}
                    $copied={copied}
                    aria-label={t("Copy email address", "نسخ البريد الإلكتروني")}
                    title={copied ? t("Copied", "تم النسخ") : t("Copy email address", "نسخ البريد الإلكتروني")}
                  >
                    {copied ? <FaCheck /> : <FaCopy />}
                  </CopyButton>
                  <VisuallyHidden role="status">
                    {copied ? t("Email address copied", "تم نسخ البريد الإلكتروني") : ""}
                  </VisuallyHidden>
                </EmailRow>
                {QUICK_LINKS.map(({ href, icon: Icon, label, external }) => (
                  <QuickLink
                    key={href}
                    href={href}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noreferrer" : undefined}
                  >
                    <Icon />
                    <span>{label}</span>
                  </QuickLink>
                ))}
              </QuickLinks>
            </InfoPanel>

            {isSent ? (
              <SentPanel
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              >
                <SentIcon aria-hidden="true">
                  <FaCheck />
                </SentIcon>
                <PanelTitle ref={sentRef} tabIndex={-1} style={{ outline: "none" }}>
                  {t("Your message is on its way!", "رسالتك في الطريق!")}
                </PanelTitle>
                <PanelText>
                  {t("Thanks for reaching out. I'll reply within 24 hours.", "شكرًا لتواصلك. سأرد خلال 24 ساعة.")}
                </PanelText>
                <SendAnother type="button" onClick={() => setIsSent(false)}>
                  {t("Send another message", "إرسال رسالة أخرى")}
                </SendAnother>
              </SentPanel>
            ) : (
              <FormPanel onSubmit={handleSubmit}>
                <FieldGroup>
                  <FieldLabel htmlFor="contact-name">{t("Name", "الاسم")}</FieldLabel>
                  <InputWrap>
                    <FaUser />
                    <StyledInput
                      id="contact-name"
                      type="text"
                      required
                      placeholder={t("Your name", "اسمك")}
                      value={formData.name}
                      onChange={(e) =>
                        updateForm({ ...formData, name: e.target.value })
                      }
                    />
                  </InputWrap>
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel htmlFor="contact-email">{t("Email", "البريد الإلكتروني")}</FieldLabel>
                  <InputWrap>
                    <FaEnvelope />
                    <StyledInput
                      id="contact-email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={formData.email}
                      onChange={(e) =>
                        updateForm({ ...formData, email: e.target.value })
                      }
                    />
                  </InputWrap>
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel htmlFor="contact-message">{t("Message", "الرسالة")}</FieldLabel>
                  <InputWrap className="multiline">
                    <FaCommentDots />
                    <StyledTextarea
                      id="contact-message"
                      required
                      rows={4}
                      placeholder={t("Tell me about the role or project...", "أخبرني عن الوظيفة أو المشروع...")}
                      value={formData.message}
                      onChange={(e) =>
                        updateForm({ ...formData, message: e.target.value })
                      }
                    />
                  </InputWrap>
                </FieldGroup>

                <SubmitRow>
                  <NeonButton ref={submitRef} type="submit" disabled={isSending}>
                    <FaPaperPlane style={t(undefined, { transform: "scaleX(-1)" })} />
                    {isSending ? t("Sending...", "جارٍ الإرسال...") : t("Send Message", "إرسال الرسالة")}
                  </NeonButton>

                  {status.message && (
                    <StatusMessage
                      $type={status.type}
                      role="status"
                      aria-live="polite"
                    >
                      {status.message}
                    </StatusMessage>
                  )}
                </SubmitRow>
              </FormPanel>
            )}
          </ContactCard>
        </ContactWrapper>
        {meteor && <Meteor from={meteor} onDone={() => setMeteor(null)} />}
      </Col>
    </Row>
  );
}
