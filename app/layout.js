import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";

export const metadata = {
  title: "COEP CS Department Internship Portal",
  description: "Centralized Internship Portal for COEP Computer Science Department students",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
