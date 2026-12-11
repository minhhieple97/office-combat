const bank = process.env.NEXT_PUBLIC_SUPPORT_TIP_BANK;
const account = process.env.NEXT_PUBLIC_SUPPORT_TIP_ACCOUNT;
const recipient = process.env.NEXT_PUBLIC_SUPPORT_TIP_RECIPIENT;

export const supportTipEnabled = process.env.NEXT_PUBLIC_SUPPORT_TIP_ENABLED === "true";

export const supportTipRecipient = {
  bank: bank || "MB Bank",
  account: account || "0000000000",
  name: recipient || "TAI KHOAN MAU",
  example: !bank || !account || !recipient,
};

export const supportTipTiers = [
  { id: "tea", amount: "5.000đ", image: "/images/support/qr-5k.png", transferNote: "MOI TRA DA" },
  { id: "juice", amount: "10.000đ", image: "/images/support/qr-10k.png", transferNote: "MOI NUOC MIA" },
  { id: "custom", amount: null, image: "/images/support/qr-custom.png", transferNote: "MOI NUOC" },
] as const;
