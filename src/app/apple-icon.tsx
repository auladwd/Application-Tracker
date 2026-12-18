import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)",
          borderRadius: "42px",
        }}
      >
        <svg
          width="124"
          height="124"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M9.5 21.5L14 10.5H17L22.5 21.5"
            stroke="#FFFFFF"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11.5 18H20.5"
            stroke="#FFFFFF"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle cx="23.5" cy="9.5" r="2.6" fill="#C4B5FD" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
