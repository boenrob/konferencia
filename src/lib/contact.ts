export const digits = (s: string) => s.replace(/[^\d]/g, "");
export const whatsappUrl = (n: string) => `https://wa.me/${digits(n)}`;
export const viberUrl = (n: string) => `viber://chat?number=%2B${digits(n)}`;
export const telUrl = (n: string) => `tel:${n.replace(/[^\d+]/g, "")}`;
