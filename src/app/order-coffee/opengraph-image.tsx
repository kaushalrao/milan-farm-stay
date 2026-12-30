import fs from "fs";
import path from "path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Estate Coffee Powder — Milan Farm Stays";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OrderCoffeeOpenGraphImage() {
  const coffeeBuffer = fs.readFileSync(
    path.join(process.cwd(), "public/images/coffee/arabica-branded.jpg")
  );
  const logoBuffer = fs.readFileSync(
    path.join(process.cwd(), "public/images/logo-emblem.png")
  );

  const coffeePhotoSrc = `data:image/jpeg;base64,${coffeeBuffer.toString("base64")}`;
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
          {/* Left: Branded Filter Coffee Photo + Milan Farm Stay Emblem Badge */}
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
                border: "8px solid #6F4E37",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#F4EDE4",
              }}
            >
              <img
                src={coffeePhotoSrc}
                alt="Milan Farm Stay Estate Coffee"
                width={310}
                height={310}
                style={{
                  width: "310px",
                  height: "310px",
                  objectFit: "cover",
                  objectPosition: "38% 50%",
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
                border: "5px solid #6F4E37",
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
                  backgroundColor: "#F4EDE4",
                  border: "2px solid #DECBB4",
                  color: "#6F4E37",
                  fontSize: "23px",
                  fontWeight: 700,
                  padding: "8px 20px",
                  borderRadius: "9999px",
                }}
              >
                Direct from Farm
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
                80/20 Estate Blend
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
              Estate Coffee Powder
            </div>

            <div
              style={{
                fontSize: "27px",
                color: "#57524A",
                lineHeight: 1.38,
                marginBottom: "28px",
              }}
            >
              Shade-grown Arabica &amp; Robusta roasted at Milan Farm Stay, Chikmagalur.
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
                  backgroundColor: "#6F4E37",
                  color: "#FFFFFF",
                  fontSize: "22px",
                  fontWeight: 700,
                  padding: "10px 22px",
                  borderRadius: "9999px",
                }}
              >
                From ₹150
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
                Filter &amp; Nice Grind · 250g – 1kg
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
