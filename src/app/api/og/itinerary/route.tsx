import fs from "fs";
import path from "path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";

interface ItineraryOgConfig {
  dayBadge: string;
  statsBadge: string;
  title: string;
  description: string;
  footerPrimary: string;
  footerSecondary: string;
  imageFile: string;
  imageMime: "image/jpeg" | "image/png";
  accent: string;
  softBg: string;
  softBorder: string;
}

const ITINERARY_OG_CONFIGS: Record<string, ItineraryOgConfig> = {
  "1": {
    dayBadge: "Day 1",
    statsBadge: "8 Stops · 265 km",
    title: "The Road Trip",
    description:
      "Bangalore to Milan Farm Stays — Scenic NH75 drive, Belur & Yagachi stops.",
    footerPrimary: "~6 hrs Drive",
    footerSecondary: "Live Route & Stops",
    imageFile: "milan_stay_arrival.jpg",
    imageMime: "image/jpeg",
    accent: "#0369A1",
    softBg: "#E8F3FA",
    softBorder: "#B3D5EA",
  },
  "2": {
    dayBadge: "Day 2",
    statsBadge: "6 Stops · 90 km",
    title: "Chikmagalur Adventure",
    description:
      "Mullayanagiri Peak, Baba Budangiri, Jhari Waterfalls & Hirekolale Lake.",
    footerPrimary: "Start 7:00 AM",
    footerSecondary: "Elevation & Live Weather",
    imageFile: "mullayanagiri.jpg",
    imageMime: "image/jpeg",
    accent: "#244234",
    softBg: "#EBF3EE",
    softBorder: "#B7D7C4",
  },
  "3": {
    dayBadge: "Day 3",
    statsBadge: "3 Stops · 70 km",
    title: "Mudigere Exploration",
    description:
      "Devaramane Viewpoint, Bettada Bhairaveshwara & heritage Malnad coffee trails.",
    footerPrimary: "Relaxed Pace",
    footerSecondary: "Golden Hour Views",
    imageFile: "devaramane_golden.jpg",
    imageMime: "image/jpeg",
    accent: "#6F4E37",
    softBg: "#F4EDE4",
    softBorder: "#DECBB4",
  },
  "4": {
    dayBadge: "Day 4",
    statsBadge: "5 Stops · 110 km",
    title: "Kalasa & Kelagur Route",
    description:
      "Kelagur Tea Estate, Horanadu Annapoorneshwari Temple & hanging bridge.",
    footerPrimary: "Leisure Morning",
    footerSecondary: "Tea Estate Loop",
    imageFile: "tea.png",
    imageMime: "image/png",
    accent: "#157347",
    softBg: "#EBF3EE",
    softBorder: "#B7D7C4",
  },
  "5": {
    dayBadge: "Treks",
    statsBadge: "3 Curated Trails",
    title: "Chikmagalur Treks",
    description:
      "Netravati Peak, Kudremukh & Bandaje Falls — trailheads, permits & elevation.",
    footerPrimary: "Advance Booking",
    footerSecondary: "Trailhead & Elevation",
    imageFile: "netravati.png",
    imageMime: "image/png",
    accent: "#9A4406",
    softBg: "#FDF3E7",
    softBorder: "#F2D1A8",
  },
};

export async function GET(request: NextRequest) {
  const dayParam = request.nextUrl.searchParams.get("day") || "2";
  const config = ITINERARY_OG_CONFIGS[dayParam] || ITINERARY_OG_CONFIGS["2"];

  const heroBuffer = fs.readFileSync(
    path.join(process.cwd(), "public/images", config.imageFile)
  );
  const logoBuffer = fs.readFileSync(
    path.join(process.cwd(), "public/images/logo-emblem.png")
  );

  const heroSrc = `data:${config.imageMime};base64,${heroBuffer.toString("base64")}`;
  const logoSrc = `data:image/png;base64,${logoBuffer.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F5F2E9",
          padding: "48px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "#FCFBF8",
            borderRadius: "40px",
            border: "3px solid #D8D1C5",
            padding: "56px 64px",
            boxShadow: "0 20px 50px rgba(30, 29, 26, 0.08)",
          }}
        >
          {/* Left: Circular Destination Photo + Milan Farm Stay Emblem Badge */}
          <div
            style={{
              display: "flex",
              position: "relative",
              width: "310px",
              height: "310px",
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: "310px",
                height: "310px",
                borderRadius: "9999px",
                overflow: "hidden",
                border: `8px solid ${config.accent}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: config.softBg,
              }}
            >
              <img
                src={heroSrc}
                alt={config.title}
                width={310}
                height={310}
                style={{
                  width: "310px",
                  height: "310px",
                  objectFit: "cover",
                }}
              />
            </div>

            {/* Corner Milan Farm Stay Logo Emblem */}
            <div
              style={{
                position: "absolute",
                bottom: "6px",
                right: "6px",
                width: "84px",
                height: "84px",
                borderRadius: "9999px",
                backgroundColor: "#FCFBF8",
                border: `5px solid ${config.accent}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "12px",
                boxShadow: "0 8px 20px rgba(30, 29, 26, 0.16)",
              }}
            >
              <img
                src={logoSrc}
                alt="Milan Farm Stays Logo"
                width={54}
                height={54}
                style={{
                  width: "54px",
                  height: "54px",
                  objectFit: "contain",
                }}
              />
            </div>
          </div>

          {/* Right: Day Badges, Title, Highlights & Footer Pills */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              marginLeft: "56px",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                marginBottom: "18px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  backgroundColor: config.softBg,
                  border: `2px solid ${config.softBorder}`,
                  color: config.accent,
                  fontSize: "23px",
                  fontWeight: 700,
                  padding: "8px 20px",
                  borderRadius: "9999px",
                }}
              >
                {config.dayBadge}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  backgroundColor: "#EFECE4",
                  border: "2px solid #D8D1C5",
                  color: "#4A463F",
                  fontSize: "23px",
                  fontWeight: 700,
                  padding: "8px 20px",
                  borderRadius: "9999px",
                }}
              >
                {config.statsBadge}
              </div>
            </div>

            <div
              style={{
                fontSize: "56px",
                fontWeight: 800,
                color: "#1E1D1A",
                lineHeight: 1.12,
                letterSpacing: "-0.02em",
                marginBottom: "16px",
                fontFamily: "serif",
              }}
            >
              {config.title}
            </div>

            <div
              style={{
                fontSize: "26px",
                color: "#57524A",
                lineHeight: 1.38,
                marginBottom: "28px",
              }}
            >
              {config.description}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  backgroundColor: config.accent,
                  color: "#FFFFFF",
                  fontSize: "22px",
                  fontWeight: 700,
                  padding: "10px 22px",
                  borderRadius: "9999px",
                }}
              >
                {config.footerPrimary}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  backgroundColor: "#F5F2E9",
                  border: "2px solid #D8D1C5",
                  color: "#1E1D1A",
                  fontSize: "22px",
                  fontWeight: 600,
                  padding: "10px 22px",
                  borderRadius: "9999px",
                }}
              >
                Milan Farm Stays · {config.footerSecondary}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    }
  );
}
