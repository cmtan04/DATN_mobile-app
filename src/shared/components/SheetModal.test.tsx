import { expect, it, jest } from "@jest/globals";
import React from "react";
import { Modal, Text } from "react-native";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SheetModal } from "./SheetModal";

const setup = () => {
  const onClose = jest.fn();
  render(
    <SheetModal visible onClose={onClose}>
      {(close) => <Text onPress={close}>Nội dung</Text>}
    </SheetModal>
  );
  return onClose;
};

it("closes when the grey area is tapped", async () => {
  const onClose = setup();
  fireEvent.press(screen.getByTestId("sheet-backdrop", { includeHiddenElements: true }));
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
});

it("closes from its content and with the Android Back button", async () => {
  const onClose = setup();
  fireEvent.press(screen.getByText("Nội dung"));
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  screen.UNSAFE_getByType(Modal).props.onRequestClose?.({} as never);
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(2));
});

it("does not slide the grey area together with the sheet", () => {
  setup();
  expect(screen.UNSAFE_getByType(Modal).props.animationType).not.toBe("slide");
});
