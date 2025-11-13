import "./globals.css";

export const metadata = {
  title: "Archie Blueprint Designer",
  description:
    "Archie is your AI architect for crafting tailored house blueprints with interactive guidance."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
