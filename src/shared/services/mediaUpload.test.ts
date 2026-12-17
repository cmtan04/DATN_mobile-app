import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { axiosClient } from "../api/axiosClient";
import { uploadImageToCloudinary, MAX_UPLOAD_IMAGE_BYTES } from "./mediaUpload";

describe("mediaUpload.uploadImageToCloudinary", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it("rejects files over 5 MB BEFORE requesting /upload/signature", async () => {
    const postSpy = jest.spyOn(axiosClient, "post");

    await expect(
      uploadImageToCloudinary({
        uri: "file:///photo.jpg",
        mimeType: "image/jpeg",
        size: MAX_UPLOAD_IMAGE_BYTES + 1,
      })
    ).rejects.toThrow(/5\s*MB/i);

    expect(postSpy).not.toHaveBeenCalled();
  });

  it("rejects unsupported MIME types BEFORE requesting /upload/signature", async () => {
    const postSpy = jest.spyOn(axiosClient, "post");

    await expect(
      uploadImageToCloudinary({
        uri: "file:///anim.gif",
        mimeType: "image/gif",
        size: 1024,
      })
    ).rejects.toThrow(/JPEG|PNG|WEBP/i);

    expect(postSpy).not.toHaveBeenCalled();
  });

  it("requests signature and uploads valid image returning secure_url", async () => {
    const postSpy = jest.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: {
        cloudName: "demo",
        apiKey: "key",
        timestamp: 1700000000,
        signature: "sig",
        folder: "stayhub",
        resourceType: "image",
        uploadUrl: "https://api.cloudinary.com/v1_1/demo/image/upload",
        maxFileSize: MAX_UPLOAD_IMAGE_BYTES,
        allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
      },
    } as never);

    const fetchMock = jest.fn(async () => ({
      ok: true,
      json: async () => ({ secure_url: "https://res.cloudinary.com/demo/avatar.webp" }),
    })) as unknown as typeof global.fetch;
    global.fetch = fetchMock;

    const url = await uploadImageToCloudinary({
      uri: "file:///avatar.webp",
      mimeType: "image/webp",
      size: 204800,
    });

    expect(postSpy).toHaveBeenCalledWith("/upload/signature", {
      resourceType: "image",
      purpose: "general",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.cloudinary.com/v1_1/demo/image/upload",
      expect.objectContaining({ method: "POST" })
    );
    expect(url).toBe("https://res.cloudinary.com/demo/avatar.webp");
  });
});
