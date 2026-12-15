import "./hub/hub.css"
import type { Metadata } from "next";
import "./globals.css";
import "./discovery.css";
import "./academy/courses.css";
export const metadata: Metadata = {
  title: "JobTrail Learn | Courses, jobs & internships",
  description: "Explore career courses, practise in interactive labs, find jobs and internships and prepare applications in one private space.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>
}
