import { createContext, useContext } from "react";

export const CareerContext = createContext(null);

export function useCareer() {
  const value = useContext(CareerContext);
  if (!value) throw new Error("useCareer must be used inside <CareerProvider>");
  return value;
}
