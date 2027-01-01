import fs from "fs";
import path from "path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Milan Farm Stay — 2 BHK Cottages & 4 BHK Estate Villa";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function StayOpenGraphImage() {
  const heroBuffer = fs.readFileSync(
    path.join(process.cwd(), "public/images/stays/farm-stay-hero.jpg")
  );
  const logoBuffer = fs.readFileSync(
    path.join(process.cwd(), "public/images/logo-emblem.png")
  );

  const heroPhotoSrc = `data:image/jpeg;base64,${heroBuffer.toString("base64")}`;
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
          {/* Left: Aerial Farm Stay Photo + Milan Farm Stay Emblem Badge */}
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
                border: "8px solid #244234",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#EBF3EE",
              }}
            >
              <img
                src={heroPhotoSrc}
                alt="Milan Farm Stay Aerial View"
                width={310}
                height={310}
                style={{
                  width: "310px",
                  height: "310px",
                  objectFit: "cover",
                  objectPosition: "50% 45%",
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
                border: "5px solid #244234",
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

          {/* Right: Title, Estate Origin & Trust Badges */}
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
                  backgroundColor: "#EBF3EE",
                  border: "2px solid #B7D7C4",
                  color: "#157347",
                  fontSize: "23px",
                  fontWeight: 700,
                  padding: "8px 20px",
                  borderRadius: "9999px",
                }}
              >
                3-Acre Coffee Estate
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  backgroundColor: "#FDECEC",
                  border: "2px solid #F5C2C4",
                  color: "#CC333C",
                  fontSize: "23px",
                  fontWeight: 700,
                  padding: "8px 20px",
                  borderRadius: "9999px",
                }}
              >
                4.97★ Guest Favorite
              </div>
            </div>

            <div
              style={{
                fontSize: "58px",
                fontWeight: 800,
                color: "#1E1D1A",
                lineHeight: 1.12,
                letterSpacing: "-0.02em",
                marginBottom: "16px",
              }}
            >
              Milan Farm Stay
            </div>

            <div
              style={{
                fontSize: "27px",
                color: "#57524A",
                lineHeight: 1.38,
                marginBottom: "28px",
              }}
            >
              Private 2 BHK cottages &amp; 4 BHK estate villa in Mudigere, Chikmagalur.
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
                  backgroundColor: "#244234",
                  color: "#FFFFFF",
                  fontSize: "22px",
                  fontWeight: 700,
                  padding: "10px 22px",
                  borderRadius: "9999px",
                }}
              >
                Pure Veg Stay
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
                Up to 12 Guests · Airbnb &amp; Direct
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
