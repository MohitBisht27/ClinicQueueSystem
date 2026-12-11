const normalizePhone = (phone: string): string => phone.replace(/\D/g, "");

export { normalizePhone };
