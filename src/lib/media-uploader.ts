import { apiFetch } from "./api-client";

async function upload(file: File, subDir: string, temporaryAvatar = false): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("subDir", subDir);
  if (temporaryAvatar) formData.append("purpose", "temporary-avatar");
  const response = await apiFetch("/api/upload", { method: "POST", body: formData });
  const result = await response.json();
  if (!response.ok || typeof result.url !== "string") throw new Error(result.error || "图片上传失败");
  return result.url;
}

/** The public signature stays compatible; ownership is resolved on the server. */
export function uploadImage(file: File, _userId: string | number, subDir = "photos") {
  return upload(file, subDir);
}

export function uploadTempAvatar(file: File) {
  return upload(file, "avatars", true);
}
