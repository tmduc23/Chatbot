// Bộ tài liệu "chưa đặt tên": lúc tự đăng ký, backend (auth_service.register) đặt tên tạm = phần trước @ của email,
// cắt 60 ký tự, rỗng thì "me". Frontend tính lại đúng quy tắc đó để biết người dùng đã đặt tên riêng chưa.

import type { Credentials } from "./types";

export function defaultCollectionName(email: string): string {
  return email.trim().toLowerCase().split("@", 1)[0].slice(0, 60) || "me";
}

// true = tên bộ vẫn là tên tạm theo email của người đang đăng nhập -> nên mời đặt tên
export function isUnnamed(name: string, credentials: Credentials | null | undefined): boolean {
  return credentials?.kind === "token" && name === defaultCollectionName(credentials.email);
}
