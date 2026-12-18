import { describe, it, expect, jest } from "@jest/globals";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { ImageSwiper } from "./ImageSwiper";

jest.mock("react-native-webview", () => {
  const React = require("react");
  const { View, Text } = require("react-native");
  return {
    WebView: ({ source }: { source: { html?: string; uri?: string } }) =>
      React.createElement(
        View,
        { testID: "mock-inline-webview" },
        React.createElement(Text, null, source.html || source.uri || "")
      ),
  };
});

describe("ImageSwiper", () => {
  it("resolves relative media URLs and opens inline WebView video modal for lowercase or uppercase VIDEO media (Q-01=A)", () => {
    render(
      <ImageSwiper
        onBack={jest.fn()}
        media={[
          { id: 1, type: "video", url: "/uploads/tour.mp4" },
          { id: 2, type: "IMAGE", url: "/uploads/photo.jpg" },
        ]}
      />
    );

    expect(screen.getByText("Video")).toBeTruthy();

    fireEvent.press(screen.getByTestId("video-slide-trigger-0"));

    expect(screen.getByTestId("inline-video-modal")).toBeTruthy();
    const webview = screen.getByTestId("mock-inline-webview");
    const htmlText = webview.findByType(
      require("react-native").Text
    ).props.children;
    expect(htmlText).toContain("<video");
    expect(htmlText).toContain("controls");
    expect(htmlText).toContain("playsinline");
    expect(htmlText).toContain("autoplay");
    expect(htmlText).toContain("/uploads/tour.mp4");
  });
});
