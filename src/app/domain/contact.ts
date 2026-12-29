/** Where to find him. The address of the e-mail is here because he asked for it. */
export const CONTACT = { github: 'https://github.com/guifami', linkedin: 'https://www.linkedin.com/in/guilherme-ruiz-da-silva-007005228/', email: 'gutu.ruiz.silva@gmail.com' } as const;

/** The most that the mail apps take in one address. */
export const LONGEST = 1500;

/** The message, ready to go from the e-mail of the visitor. The site has no server, so it sends nothing by itself. */
export function writeMail(subject: string, body: string): { app: string; gmail: string } {
  const [title, text] = [subject.trim().slice(0, 150), body.trim().slice(0, LONGEST).replace(/\r?\n/g, '\r\n')].map(encodeURIComponent);
  return {
    app: `mailto:${CONTACT.email}?subject=${title}&body=${text}`,
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT.email)}&su=${title}&body=${text}`,
  };
}
