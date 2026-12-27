import { createTransport } from "nodemailer"
import type { Mail } from "./createAuth"

/** @param url e.g. smtps://user:password@smtp.example.com */
export function createMailer(url: string, from: string) {
  const transport = createTransport(url)
  return async (mail: Mail) => {
    await transport.sendMail({ from, ...mail })
  }
}
