import { expect, it, jest } from "@jest/globals";
import React from "react";
import { Modal } from "react-native";
import { render, screen } from "@testing-library/react-native";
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
