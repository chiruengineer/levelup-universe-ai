import "@fontsource-variable/space-grotesk";
import "./style.css";
import "./game.css";
export const metadata = {
  title: "LevelUp Universe AI • Play. Learn. Evolve.",
  description: "Interactive labs in science, business and technology.",
  icons: { icon: "/levelup.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
