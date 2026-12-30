export function cleanDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function isValidIndianMobile(mobile: string): boolean {
  return /^[6-9]\d{9}$/.test(cleanDigits(mobile));
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidOtp(otp: string, length = 6): boolean {
  return new RegExp(`^\\d{${length}}$`).test(otp.trim());
}

export function isValidPan(pan: string): boolean {
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan.trim().toUpperCase());
}

export function isValidAadhaar(aadhaar: string): boolean {
  return /^\d{12}$/.test(cleanDigits(aadhaar));
}

export function isValidPassport(passport: string): boolean {
  return /^[A-Z][0-9]{7}$/.test(passport.trim().toUpperCase());
}

export function isValidIndianPincode(pincode: string): boolean {
  return /^[1-9]\d{5}$/.test(cleanDigits(pincode));
}