import fs from "fs";
import path from "path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Chef Prasad — Prasad Home Made Food";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OrderFoodOpenGraphImage() {
  const imageBuffer = fs.readFileSync(
    path.join(process.cwd(), "public/images/prasad_chef.jpg")
  );
  const chefPhotoSrc = `data:image/jpeg;base64,${imageBuffer.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F7F3EA",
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
            boxShadow: "0 20px 50px rgba(31, 36, 33, 0.08)",
          }}
        >
          {/* Left: Chef Prasad Portrait + Leaf/Chef Badge */}
          <div
            style={{
              display: "flex",
              position: "relative",
              width: "300px",
              height: "300px",
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: "300px",
                height: "300px",
                borderRadius: "9999px",
                overflow: "hidden",
                border: "8px solid #157347",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#EBF3EE",
              }}
            >
              <img
                src={chefPhotoSrc}
                alt="Chef Prasad"
                width={300}
                height={300}
                style={{
                  width: "300px",
                  height: "300px",
                  objectFit: "cover",
                  objectPosition: "52% 28%",
                }}
              />
            </div>

            {/* Corner Culinary Badge */}
            <div
              style={{
                position: "absolute",
                bottom: "8px",
                right: "8px",
                width: "72px",
                height: "72px",
                borderRadius: "9999px",
                backgroundColor: "#157347",
                border: "6px solid #FCFBF8",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="34"
                height="34"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z" />
                <path d="M6 17h12" />
              </svg>
            </div>
          </div>

          {/* Right: Title, Kitchen Name & Trust Badges */}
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
                  fontSize: "24px",
                  fontWeight: 700,
                  padding: "8px 20px",
                  borderRadius: "9999px",
                }}
              >
                100% Pure Veg
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  backgroundColor: "#FDF3E7",
                  border: "2px solid #F2D1A8",
                  color: "#9A4406",
                  fontSize: "24px",
                  fontWeight: 800,
                  padding: "8px 20px",
                  borderRadius: "9999px",
                }}
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="#9A4406"
                  stroke="#9A4406"
                  strokeWidth="1.5"
                >
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
                <span>5.0</span>
              </div>
            </div>

            <div
              style={{
                fontSize: "64px",
                fontWeight: 800,
                color: "#1F2421",
                lineHeight: 1.1,
                marginBottom: "14px",
                fontFamily: "serif",
              }}
            >
              Chef Prasad
            </div>

            <div
              style={{
                fontSize: "34px",
                fontWeight: 700,
                color: "#15422B",
                lineHeight: 1.25,
                marginBottom: "16px",
              }}
            >
              Prasad Home Made Food
            </div>

            <div
              style={{
                fontSize: "26px",
                fontWeight: 500,
                color: "#575D57",
                lineHeight: 1.4,
              }}
            >
              Fresh, home-cooked vegetarian meals · Order 4 hrs ahead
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
