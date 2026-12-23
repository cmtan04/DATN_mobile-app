import { expect, it, jest } from "@jest/globals";
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { render, screen } from "@testing-library/react-native";
import { CategoryBar } from "./CategoryBar";

it("gives every place type its own icon", () => {
  const codes = ["guesthouse", "hotel", "house", "homestay", "camping", "resort", "villa"];
  render(
    <CategoryBar
      categories={codes.map((code, i) => ({ id: i + 1, name: code, code })) as never}
      onSelectCategory={jest.fn()}
    />
  );
  const names = screen.UNSAFE_getAllByType(Ionicons).map((icon) => icon.props.name);
  expect(new Set(names).size).toBe(codes.length + 1);
});
