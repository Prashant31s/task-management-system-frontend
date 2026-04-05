"use client";

import { Toaster } from "react-hot-toast";

export function ToasterProvider() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 2200,
        style: {
          background: "#0f172a",
          color: "#f8fafc",
          border: "1px solid #1e293b",
        },
      }}
    />
  );
}
