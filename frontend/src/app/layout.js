import "./globals.css";

export const metadata = {
  title: "GrowEasy | AI-Powered CRM CSV Importer",
  description: "Upload any lead CSV export and let our AI map, clean, and import it into the GrowEasy CRM schema in batches.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
