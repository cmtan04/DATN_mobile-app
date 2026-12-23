import React from "react";
import { Alert as NativeAlert, Modal, Platform } from "react-native";
import { act, fireEvent, render } from "@testing-library/react-native";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Alert, AppDialogHost } from "./AppDialog";

describe("AppDialog", () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, "OS", "android");
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  const pressBack = (view: ReturnType<typeof render>) =>
    act(() => view.UNSAFE_getByType(Modal).props.onRequestClose());

  it("shows the message and closes with one button", () => {
    const view = render(<AppDialogHost />);
    expect(view.toJSON()).toBeNull();

    act(() => Alert.alert("Thiếu thông tin", "Vui lòng nhập đầy đủ."));
    expect(view.getByText("Vui lòng nhập đầy đủ.")).toBeTruthy();

    fireEvent.press(view.getByText("Đã hiểu"));
    expect(view.toJSON()).toBeNull();
  });

  it("runs the pressed action once, even on a double tap", () => {
    const onConfirm = jest.fn();
    const view = render(<AppDialogHost />);
    act(() =>
      Alert.alert("Đăng xuất", "Chắc chưa?", [
        { text: "Hủy", style: "cancel" },
        { text: "Đồng ý", style: "destructive", onPress: onConfirm },
      ])
    );

    const button = view.getByText("Đồng ý");
    act(() => {
      fireEvent.press(button);
      fireEvent.press(button);
    });
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(view.toJSON()).toBeNull();
  });

  it("treats Back as cancel, never as the action", () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    const view = render(<AppDialogHost />);
    act(() =>
      Alert.alert("Hủy đơn", undefined, [
        { text: "Không", style: "cancel", onPress: onCancel },
        { text: "Hủy đơn này", style: "destructive", onPress: onConfirm },
      ])
    );

    pressBack(view);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(view.toJSON()).toBeNull();
  });

  it("shows a second message after the first is closed", () => {
    const view = render(<AppDialogHost />);
    act(() => {
      Alert.alert("Một");
      Alert.alert("Hai");
    });
    expect(view.queryByText("Hai")).toBeNull();
    pressBack(view);
    expect(view.getByText("Hai")).toBeTruthy();
    pressBack(view);
    expect(view.toJSON()).toBeNull();
  });

  it("keeps the system dialog on iOS", () => {
    jest.replaceProperty(Platform, "OS", "ios");
    const native = jest.spyOn(NativeAlert, "alert").mockImplementation(() => {});
    const view = render(<AppDialogHost />);
    act(() => Alert.alert("Lỗi", "Thử lại"));
    expect(native).toHaveBeenCalledWith("Lỗi", "Thử lại");
    expect(view.toJSON()).toBeNull();
  });
});
