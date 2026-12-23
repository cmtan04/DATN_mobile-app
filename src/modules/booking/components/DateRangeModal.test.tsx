import { expect, it, jest } from "@jest/globals";
import React from "react";
import { Modal } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { DateRangeModal } from "./DateRangeModal";

it("closes with the Android Back button", () => {
  const onClose = jest.fn();
  render(
    <DateRangeModal
      visible
      initialStartDate="2030-05-10"
      initialEndDate="2030-05-11"
      onClose={onClose}
      onConfirm={jest.fn()}
    />
  );
  screen.UNSAFE_getByType(Modal).props.onRequestClose?.({} as never);
  expect(onClose).toHaveBeenCalledTimes(1);
});

it("reads out full dates and moves between months", () => {
  render(
    <DateRangeModal
      visible
      initialStartDate="2030-05-10"
      initialEndDate="2030-05-11"
      onClose={jest.fn()}
      onConfirm={jest.fn()}
    />
  );
  expect(screen.getByLabelText("10/05/2030")).toBeSelected();
  expect(screen.getByLabelText("20/05/2030")).not.toBeSelected();
  fireEvent.press(screen.getByLabelText("Tháng sau"));
  expect(screen.getByLabelText("20/06/2030")).toBeTruthy();
  fireEvent.press(screen.getByLabelText("Tháng trước"));
  expect(screen.getByLabelText("20/05/2030")).toBeTruthy();
});
