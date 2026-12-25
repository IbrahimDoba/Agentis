import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google"

// Home page only for now; the dashboard keeps Space Grotesk until the owner
// has seen Geist on the landing page.
export const geist = Geist({ subsets: ["latin"], variable: "--font-geist" })
export const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" })

// Heavy display face for the /start page, where the headline is the design.
export const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["800"], variable: "--font-display" })
