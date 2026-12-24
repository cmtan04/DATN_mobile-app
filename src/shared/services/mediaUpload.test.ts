import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import axios from "axios";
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

    // Expo replaces the global fetch with expo/fetch, which refuses { uri, type, name } parts.
    global.fetch = jest.fn(async () => {
      throw new Error("Unsupported FormDataPart implementation");
    }) as unknown as typeof global.fetch;
    const uploadSpy = jest.spyOn(axios, "post").mockResolvedValueOnce({
      data: { secure_url: "https://res.cloudinary.com/demo/avatar.webp" },
    } as never);

    const url = await uploadImageToCloudinary({
      uri: "file:///avatar.webp",
      mimeType: "image/webp",
      size: 204800,
    });

    expect(postSpy).toHaveBeenCalledWith("/upload/signature", {
      resourceType: "image",
      purpose: "general",
    });
    expect(uploadSpy).toHaveBeenCalledWith(
      "https://api.cloudinary.com/v1_1/demo/image/upload",
      expect.any(FormData),
      expect.anything()
    );
    expect(url).toBe("https://res.cloudinary.com/demo/avatar.webp");
  });

  it("shows the reason Cloudinary gives when it refuses the image", async () => {
    jest.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: { uploadUrl: "https://api.cloudinary.com/v1_1/demo/image/upload" },
    } as never);
    jest.spyOn(axios, "post").mockResolvedValueOnce({
      status: 401,
      data: { error: { message: "Invalid Signature" } },
    } as never);

    await expect(
      uploadImageToCloudinary({ uri: "file:///avatar.png", mimeType: "image/png" })
    ).rejects.toThrow("Invalid Signature");
  });
});
