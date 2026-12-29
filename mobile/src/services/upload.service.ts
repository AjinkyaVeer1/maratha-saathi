import { mobileRequest } from "./api";

export const uploadService = {
  async uploadImage(params: {
    uri: string;
    memberId: string;
    kind: "photo" | "kyc_pan";
    mimeType?: "image/jpeg" | "image/png" | "image/webp";
    fileName?: string;
  }) {
    const type = params.mimeType ?? "image/jpeg";
    const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
    const name = params.fileName ?? `${params.kind}-${Date.now()}.${ext}`;

    const formData = new FormData();
    formData.append("memberId", params.memberId);
    formData.append("kind", params.kind);
    formData.append("file", {
      uri: params.uri,
      name,
      type,
    } as unknown as Blob);

    return mobileRequest<{ id: string; key: string; kind: string }>(
      "/media/upload",
      { method: "POST", body: formData }
    );
  },
};