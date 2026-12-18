const normalizePhone = (phone: string): string => {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
};

export { normalizePhone };
