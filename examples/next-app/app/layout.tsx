import type { ReactNode } from "react";
import "h2-react-file-browser/style.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          maxWidth: 1050,
          margin: "24px auto",
          paddingInline: 18,
          fontFamily: "system-ui, sans-serif",
        }}
      >
        {children}
      </body>
    </html>
  );
}
