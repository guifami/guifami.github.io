import { CONTACT, LONGEST, writeMail } from './contact';

describe('the e-mail', () => {
  it('carries what was written, and nothing can escape from it', () => {
    const { app, gmail } = writeMail(' Vaga & café ', 'Oi!\nTudo bem? <b>&cc=x@y.z');
    const sent = new URL(app);
    expect(sent.protocol).toBe('mailto:');
    expect(sent.pathname).toBe(CONTACT.email);
    expect(Object.fromEntries(new URLSearchParams(app.split('?')[1]))).toEqual({ subject: 'Vaga & café', body: 'Oi!\r\nTudo bem? <b>&cc=x@y.z' });
    expect(new URL(gmail).hostname).toBe('mail.google.com');
    expect(new URL(gmail).searchParams.get('to')).toBe(CONTACT.email);
    expect(new URL(gmail).searchParams.get('body')).toBe('Oi!\r\nTudo bem? <b>&cc=x@y.z');
  });
  it('is never longer than a mail app can take', () => expect(new URLSearchParams(writeMail('a', 'b'.repeat(9999)).app.split('?')[1]).get('body')).toHaveLength(LONGEST));
});
