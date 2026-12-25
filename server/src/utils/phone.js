/**
 * Normalizes phone numbers, specifically Egyptian numbers, to international WhatsApp format.
 * Format for wa.me URL must be: 201xxxxxxxxx (digits only, no '+' or spaces).
 */

const arabicToWesternDigits = (str) => {
  if (!str) return '';
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return str.toString().replace(/[٠-٩]/g, (d) => arabicDigits.indexOf(d).toString());
};

export const normalizeEgyptianPhone = (rawInput) => {
  if (!rawInput) return { normalized: '', formatted: '', isValid: false, original: '' };

  const original = rawInput.toString().trim();
  let cleaned = arabicToWesternDigits(original);

  // Remove spaces, hyphens, parentheses, dots
  cleaned = cleaned.replace(/[\s\-\(\)\.]/g, '');

  // Remove leading plus or 00
  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  } else if (cleaned.startsWith('00')) {
    cleaned = cleaned.substring(2);
  }

  // If local Egyptian number starting with 01 (11 digits: 010, 011, 012, 015)
  if (/^01[0125]\d{8}$/.test(cleaned)) {
    cleaned = '20' + cleaned.substring(1); // remove leading 0, prepend 20
  }
  // If 10 digits starting with 10, 11, 12, 15 (without leading 0)
  else if (/^1[0125]\d{8}$/.test(cleaned)) {
    cleaned = '20' + cleaned;
  }
  // If starts with 2001 (double zero mistake)
  else if (/^2001[0125]\d{8}$/.test(cleaned)) {
    cleaned = '20' + cleaned.substring(3);
  }

  // Validate Egyptian international format: 20 followed by 10/11/12/15 and 8 digits (total 12 digits)
  const isEgyptian = /^201[0125]\d{8}$/.test(cleaned);
  // General international validation (digits only, 8-15 chars)
  const isValid = isEgyptian || /^\d{8,15}$/.test(cleaned);

  // Format for display: +20 101 234 5678
  let formatted = cleaned;
  if (isEgyptian) {
    formatted = `+20 ${cleaned.substring(2, 5)} ${cleaned.substring(5, 8)} ${cleaned.substring(8)}`;
  } else if (cleaned.length > 4) {
    formatted = `+${cleaned}`;
  }

  return {
    normalized: cleaned, // For WhatsApp URL (wa.me/{normalized})
    formatted,          // For UI presentation
    isValid,
    isEgyptian,
    original,
  };
};

/**
 * Builds the WhatsApp Click-to-Chat URL
 * https://wa.me/<number>?text=<urlencoded_text>
 */
export const buildWhatsAppUrl = (phoneNumber, messageText) => {
  const { normalized } = normalizeEgyptianPhone(phoneNumber);
  const encodedText = encodeURIComponent(messageText || '');
  return `https://wa.me/${normalized}?text=${encodedText}`;
};

export default {
  normalizeEgyptianPhone,
  buildWhatsAppUrl,
};
