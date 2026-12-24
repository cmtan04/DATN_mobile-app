import axios from "axios";
import { axiosClient } from "../api/axiosClient";
import {
  IMAGE_ALLOWED_MIME_TYPES,
  MAX_UPLOAD_IMAGE_BYTES,
} from "../utils/authValidation";

export { MAX_UPLOAD_IMAGE_BYTES };

export interface UploadSignatureRequest {
  resourceType: "image";
  purpose: "general";
}

export interface UploadSignatureResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  resourceType: "image" | "video";
  uploadUrl: string;
  maxFileSize?: number;
  allowedMimeTypes?: string[];
}

export interface UploadAsset {
  uri: string;
  mimeType?: string | null;
  size?: number | null;
  fileName?: string | null;
}

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const resolveUploadMimeType = (asset: UploadAsset): string => {
  if (asset.mimeType && asset.mimeType.trim()) {
    return asset.mimeType.trim().toLowerCase();
  }
  const source = asset.fileName || asset.uri || "";
  const clean = source.split("?")[0];
  const ext = clean.split(".").pop()?.toLowerCase() || "";
  return MIME_BY_EXT[ext] || "";
};

export const validateUploadAsset = (
  asset: UploadAsset,
  maxBytes: number = MAX_UPLOAD_IMAGE_BYTES,
  allowedMimeTypes: readonly string[] = IMAGE_ALLOWED_MIME_TYPES
): { mimeType: string; fileName: string } => {
  if (!asset?.uri?.trim()) {
    throw new Error("Tệp ảnh không hợp lệ.");
  }

  const mimeType = resolveUploadMimeType(asset);
  if (!mimeType || !allowedMimeTypes.includes(mimeType)) {
    throw new Error("Chỉ hỗ trợ ảnh định dạng JPEG, PNG hoặc WEBP.");
  }

  if (typeof asset.size === "number") {
    if (asset.size <= 0 || asset.size > maxBytes) {
      throw new Error("Dung lượng ảnh tối đa là 5 MB.");
    }
  }

  const ext = EXT_BY_MIME[mimeType] || "jpg";
  const fileName = asset.fileName?.trim() || `upload-${Date.now()}.${ext}`;

  return { mimeType, fileName };
};

export const uploadImageToCloudinary = async (
  asset: UploadAsset
): Promise<string> => {
  const { mimeType, fileName } = validateUploadAsset(asset);

  const sigPayload: UploadSignatureRequest = {
    resourceType: "image",
    purpose: "general",
  };
  const { data: sig } = await axiosClient.post<UploadSignatureResponse>(
    "/upload/signature",
    sigPayload
  );

  const serverAllowed = sig.allowedMimeTypes?.length
    ? sig.allowedMimeTypes
    : IMAGE_ALLOWED_MIME_TYPES;
  const effectiveMaxBytes = sig.maxFileSize
    ? Math.min(MAX_UPLOAD_IMAGE_BYTES, sig.maxFileSize)
    : MAX_UPLOAD_IMAGE_BYTES;
  validateUploadAsset(asset, effectiveMaxBytes, serverAllowed);

  const formData = new FormData();
  formData.append("file", {
    uri: asset.uri,
    type: mimeType,
    name: fileName,
  } as unknown as Blob);
  formData.append("api_key", sig.apiKey);
  formData.append("timestamp", String(sig.timestamp));
  formData.append("signature", sig.signature);
  formData.append("folder", sig.folder);

  // Not fetch: Expo's global fetch refuses { uri } file parts. Not axiosClient: it would send our token.
  const { data: uploadResult } = await axios.post<{
    secure_url?: string;
    error?: { message?: string };
  }>(sig.uploadUrl, formData, { validateStatus: () => true });

  if (!uploadResult?.secure_url) {
    throw new Error(
      uploadResult?.error?.message || "Tải ảnh lên máy chủ lưu trữ thất bại."
    );
  }

  return uploadResult.secure_url;
};
